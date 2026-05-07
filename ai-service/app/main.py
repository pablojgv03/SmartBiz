from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import analysis, predictions

app = FastAPI(
    title="SmartBiz AI Service",
    description="Microservicio de análisis predictivo e inteligencia de negocio",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analysis.router, prefix="/analysis", tags=["Analysis"])
app.include_router(predictions.router, prefix="/predictions", tags=["Predictions"])


@app.get("/health")
def health():
    return {"status": "ok", "service": "smartbiz-ai"}
