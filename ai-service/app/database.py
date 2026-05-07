import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://smartbiz:smartbiz_password@localhost:5432/smartbiz_db")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def fetch_sales(business_id: str, days: int = 180):
    """Fetch sales data as a pandas DataFrame."""
    import pandas as pd

    query = text("""
        SELECT
            s.id,
            s.total,
            s.sold_at,
            EXTRACT(DOW FROM s.sold_at) AS day_of_week,
            EXTRACT(HOUR FROM s.sold_at) AS hour_of_day,
            EXTRACT(MONTH FROM s.sold_at) AS month,
            EXTRACT(YEAR FROM s.sold_at) AS year,
            s.status
        FROM sales s
        WHERE s.business_id = :business_id
          AND s.sold_at >= NOW() - INTERVAL ':days days'
          AND s.status = 'COMPLETED'
        ORDER BY s.sold_at ASC
    """)

    raw_query = f"""
        SELECT
            s.id,
            CAST(s.total AS FLOAT) as total,
            s.sold_at,
            EXTRACT(DOW FROM s.sold_at) AS day_of_week,
            EXTRACT(HOUR FROM s.sold_at) AS hour_of_day,
            EXTRACT(MONTH FROM s.sold_at) AS month,
            EXTRACT(YEAR FROM s.sold_at) AS year,
            s.status
        FROM sales s
        WHERE s.business_id = '{business_id}'
          AND s.sold_at >= NOW() - INTERVAL '{days} days'
          AND s.status = 'COMPLETED'
        ORDER BY s.sold_at ASC
    """

    with engine.connect() as conn:
        result = conn.execute(text(raw_query))
        rows = result.fetchall()
        columns = result.keys()
        df = pd.DataFrame(rows, columns=columns)

    if not df.empty:
        df['sold_at'] = pd.to_datetime(df['sold_at'])
        df['date'] = df['sold_at'].dt.date
        df['week'] = df['sold_at'].dt.isocalendar().week.astype(int)

    return df
