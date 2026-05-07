from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import PolynomialFeatures
from sklearn.metrics import mean_absolute_error
from app.database import fetch_sales

router = APIRouter()


class PredictionRequest(BaseModel):
    business_id: str
    days_ahead: Optional[int] = 14
    training_days: Optional[int] = 90


@router.post("/revenue")
def predict_revenue(req: PredictionRequest):
    """Predict revenue for the next N days using polynomial regression."""
    try:
        df = fetch_sales(req.business_id, req.training_days)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

    if df.empty or len(df) < 14:
        raise HTTPException(status_code=400, detail="Not enough data for prediction (minimum 14 days)")

    # Aggregate to daily revenue
    daily = df.groupby('date')['total'].sum().reset_index()
    daily = daily.sort_values('date').reset_index(drop=True)
    daily['day_num'] = range(len(daily))

    X = daily[['day_num']].values
    y = daily['total'].values

    # Polynomial regression (degree 2 for trend capture)
    poly = PolynomialFeatures(degree=2)
    X_poly = poly.fit_transform(X)

    model = LinearRegression()
    model.fit(X_poly, y)

    # In-sample MAE
    y_pred_train = model.predict(X_poly)
    mae = float(mean_absolute_error(y, y_pred_train))

    # Predict future days
    last_day = int(daily['day_num'].max())
    future_days = np.array([[last_day + i + 1] for i in range(req.days_ahead)])
    future_poly = poly.transform(future_days)
    predictions_raw = model.predict(future_poly)

    # Clip negative predictions and add confidence interval
    avg_daily = float(daily['total'].mean())
    std_daily = float(daily['total'].std())

    predictions = []
    base_date = pd.Timestamp(daily['date'].max())

    for i, pred in enumerate(predictions_raw):
        pred_value = max(0.0, float(pred))
        future_date = base_date + pd.Timedelta(days=i + 1)
        predictions.append({
            "date": str(future_date.date()),
            "predicted_revenue": round(pred_value, 2),
            "lower_bound": round(max(0.0, pred_value - mae), 2),
            "upper_bound": round(pred_value + mae, 2),
        })

    total_predicted = sum(p['predicted_revenue'] for p in predictions)
    growth_vs_avg = ((total_predicted / req.days_ahead) - avg_daily) / avg_daily * 100 if avg_daily > 0 else 0

    # Weekly breakdown
    weekly_predicted = []
    for week_start in range(0, req.days_ahead, 7):
        week_preds = predictions[week_start:week_start + 7]
        weekly_total = sum(p['predicted_revenue'] for p in week_preds)
        weekly_predicted.append({
            "week": len(weekly_predicted) + 1,
            "total": round(weekly_total, 2),
            "avg_daily": round(weekly_total / len(week_preds), 2),
        })

    return {
        "model": "polynomial_regression_degree_2",
        "training_days": req.training_days,
        "days_ahead": req.days_ahead,
        "model_metrics": {
            "mae": round(mae, 2),
            "avg_daily_revenue": round(avg_daily, 2),
            "std_daily_revenue": round(std_daily, 2),
        },
        "summary": {
            "total_predicted": round(total_predicted, 2),
            "avg_daily_predicted": round(total_predicted / req.days_ahead, 2),
            "growth_vs_avg_pct": round(growth_vs_avg, 2),
        },
        "daily_predictions": predictions,
        "weekly_breakdown": weekly_predicted,
    }


@router.post("/insights")
def generate_ml_insights(req: PredictionRequest):
    """Generate data-driven insights from historical patterns."""
    try:
        df = fetch_sales(req.business_id, 90)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

    if df.empty:
        return {"insights": [], "message": "No hay suficientes datos para generar insights"}

    insights = []

    # Trend analysis (last 30 days vs previous 30)
    now = df['sold_at'].max()
    last_30 = df[df['sold_at'] >= now - pd.Timedelta(days=30)]['total'].sum()
    prev_30 = df[
        (df['sold_at'] >= now - pd.Timedelta(days=60)) &
        (df['sold_at'] < now - pd.Timedelta(days=30))
    ]['total'].sum()

    if prev_30 > 0:
        growth = ((last_30 - prev_30) / prev_30) * 100
        insights.append({
            "type": "TREND",
            "severity": "SUCCESS" if growth > 0 else "WARNING",
            "title": f"Tendencia {'positiva' if growth > 0 else 'negativa'}: {growth:+.1f}%",
            "message": f"Tus ventas de los últimos 30 días (€{last_30:.2f}) {'superan' if growth > 0 else 'están por debajo de'} el período anterior (€{prev_30:.2f}) en un {abs(growth):.1f}%.",
            "data": {"growth_pct": round(growth, 2), "current_30d": round(float(last_30), 2), "prev_30d": round(float(prev_30), 2)},
        })

    # Best performing day
    if len(df) >= 7:
        dow_labels = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
        dow_rev = df.groupby('day_of_week')['total'].sum()
        best_dow = int(dow_rev.idxmax())
        total_rev = float(dow_rev.sum())
        best_pct = float(dow_rev[best_dow] / total_rev * 100) if total_rev > 0 else 0

        insights.append({
            "type": "RECOMMENDATION",
            "severity": "INFO",
            "title": f"Tu mejor día: {dow_labels[best_dow]}",
            "message": f"Los {dow_labels[best_dow]} concentran el {best_pct:.0f}% de los ingresos semanales. Asegura máxima disponibilidad ese día.",
            "data": {"best_day": dow_labels[best_dow], "percentage": round(best_pct, 1)},
        })

    # Peak hour
    if len(df) >= 7:
        hour_rev = df.groupby('hour_of_day')['total'].sum()
        peak_hour = int(hour_rev.idxmax())
        insights.append({
            "type": "RECOMMENDATION",
            "severity": "INFO",
            "title": f"Hora pico: {peak_hour:02d}:00",
            "message": f"El mayor volumen de ventas ocurre alrededor de las {peak_hour:02d}:00. Considera reforzar el personal en esa franja.",
            "data": {"peak_hour": peak_hour, "revenue": round(float(hour_rev[peak_hour]), 2)},
        })

    # Anomaly detection: sales significantly below average
    daily = df.groupby('date')['total'].sum()
    if len(daily) >= 7:
        mean_daily = float(daily.mean())
        std_daily = float(daily.std())
        recent_days = list(daily.tail(7))
        low_days = [d for d in recent_days if d < mean_daily - 1.5 * std_daily]

        if low_days:
            insights.append({
                "type": "ALERT",
                "severity": "WARNING",
                "title": "Días con ventas anormalmente bajas",
                "message": f"En los últimos 7 días, {len(low_days)} jornada(s) registraron ventas significativamente por debajo de la media (€{mean_daily:.2f}/día). Revisa si hubo incidencias.",
                "data": {"affected_days": len(low_days), "avg_daily": round(mean_daily, 2)},
            })

    return {"insights": insights, "data_points": len(df)}
