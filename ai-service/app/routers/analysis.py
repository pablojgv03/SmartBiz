from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import pandas as pd
from app.database import fetch_sales

router = APIRouter()


class AnalysisRequest(BaseModel):
    business_id: str
    days: Optional[int] = 90


@router.post("/sales-summary")
def analyze_sales(req: AnalysisRequest):
    """Full statistical analysis of sales data."""
    try:
        df = fetch_sales(req.business_id, req.days)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

    if df.empty:
        return {"error": "No sales data available", "business_id": req.business_id}

    # Basic stats
    total_revenue = float(df['total'].sum())
    avg_ticket = float(df['total'].mean())
    total_sales = len(df)
    std_ticket = float(df['total'].std())

    # Daily revenue grouping
    daily = df.groupby('date')['total'].agg(['sum', 'count']).reset_index()
    daily.columns = ['date', 'revenue', 'sales_count']
    daily['date'] = daily['date'].astype(str)

    # Day of week analysis
    dow_labels = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
    dow = df.groupby('day_of_week')['total'].agg(['sum', 'count', 'mean']).reset_index()
    dow.columns = ['day_of_week', 'revenue', 'count', 'avg_ticket']
    dow['day_name'] = dow['day_of_week'].apply(lambda x: dow_labels[int(x)])
    best_day = dow.loc[dow['revenue'].idxmax()]

    # Hour analysis
    hour = df.groupby('hour_of_day')['total'].agg(['sum', 'count']).reset_index()
    hour.columns = ['hour', 'revenue', 'count']
    peak_hour = hour.loc[hour['revenue'].idxmax()]

    # Weekly trend
    df['week_num'] = (df['sold_at'] - df['sold_at'].min()).dt.days // 7
    weekly = df.groupby('week_num')['total'].sum().reset_index()
    weekly.columns = ['week', 'revenue']

    # Month-over-month if enough data
    mom_growth = None
    if len(df) > 0:
        df_sorted = df.sort_values('sold_at')
        now = df_sorted['sold_at'].max()
        start_current = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        start_prev = (start_current - pd.DateOffset(months=1))
        end_prev = start_current

        current_rev = float(df[df['sold_at'] >= start_current]['total'].sum())
        prev_rev = float(df[(df['sold_at'] >= start_prev) & (df['sold_at'] < end_prev)]['total'].sum())

        if prev_rev > 0:
            mom_growth = round(((current_rev - prev_rev) / prev_rev) * 100, 2)

    return {
        "summary": {
            "total_revenue": round(total_revenue, 2),
            "total_sales": total_sales,
            "avg_ticket": round(avg_ticket, 2),
            "std_ticket": round(std_ticket, 2),
            "days_analyzed": req.days,
            "mom_growth_pct": mom_growth,
        },
        "best_day": {
            "name": best_day['day_name'],
            "revenue": round(float(best_day['revenue']), 2),
            "count": int(best_day['count']),
        },
        "peak_hour": {
            "hour": int(peak_hour['hour']),
            "label": f"{int(peak_hour['hour']):02d}:00",
            "revenue": round(float(peak_hour['revenue']), 2),
        },
        "daily_data": daily.to_dict(orient='records'),
        "by_day_of_week": dow[['day_name', 'revenue', 'count', 'avg_ticket']].round(2).to_dict(orient='records'),
        "weekly_trend": weekly.to_dict(orient='records'),
    }
