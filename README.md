# SmartBiz AI

**Plataforma SaaS de gestión y análisis inteligente de negocio**

SmartBiz AI es una plataforma moderna para pequeños y medianos negocios que combina gestión operativa, visualización de datos avanzada e inteligencia artificial aplicada para ofrecer insights automáticos y predicciones de comportamiento futuro.

---

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | Next.js 15 (App Router), TypeScript, TailwindCSS, shadcn/ui, Recharts |
| Backend | NestJS, TypeScript, Prisma ORM, JWT + Refresh Tokens |
| Base de datos | PostgreSQL 16 |
| IA / Analytics | FastAPI, Python 3.12, pandas, scikit-learn |
| Infraestructura | Docker, docker-compose |

---

## Arquitectura

```
┌─────────────────┐     HTTP      ┌──────────────────┐     SQL      ┌─────────────┐
│   Next.js 15    │ ────────────► │    NestJS API    │ ───────────► │ PostgreSQL  │
│   (Puerto 3000) │               │   (Puerto 3001)  │              │ (Puerto 5432│
└─────────────────┘               └──────────────────┘              └─────────────┘
                                         │
                                         │ HTTP interno
                                         ▼
                                  ┌──────────────────┐
                                  │  FastAPI AI      │
                                  │  (Puerto 8000)   │
                                  └──────────────────┘
```

### Decisiones de arquitectura

- **Separación de servicios**: El microservicio IA es independiente del backend principal, lo que permite escalar el procesamiento analítico de forma autónoma y usar Python con sus librerías ML sin afectar al servidor Node.
- **NestJS para el backend**: Arquitectura modular con DI, decoradores y tipado estricto. Equivalente en solidez a Spring Boot pero en el ecosistema TypeScript.
- **Prisma ORM**: Migración automática de esquemas, client type-safe generado, y excelente DX comparado con TypeORM o Sequelize.
- **JWT + Refresh Tokens**: Sesiones seguras con access tokens de corta duración (15min) y refresh tokens de larga duración (7d) hasheados en DB.
- **Next.js App Router**: Server Components donde tiene sentido, Client Components para interactividad, sin overhead innecesario.

---

## Estructura del Proyecto

```
SmartBiz/
├── frontend/                   # Next.js 15 App
│   ├── app/
│   │   ├── (auth)/             # Login, Register
│   │   └── (dashboard)/        # Dashboard, Analytics, Insights, Products, Sales, Customers
│   ├── components/
│   │   ├── dashboard/          # KPI cards, charts, tables
│   │   └── layout/             # Sidebar, Topbar
│   ├── lib/                    # API client (axios)
│   ├── store/                  # Zustand (auth state)
│   └── types/                  # TypeScript interfaces
│
├── backend/                    # NestJS API
│   ├── src/
│   │   ├── auth/               # JWT auth, guards, strategies
│   │   ├── analytics/          # Dashboard KPIs, charts
│   │   ├── insights/           # IA insights engine
│   │   ├── products/           # CRUD productos
│   │   ├── sales/              # CRUD ventas
│   │   ├── customers/          # CRUD clientes
│   │   ├── business/           # Configuración del negocio
│   │   ├── users/              # Perfil de usuario
│   │   ├── prisma/             # PrismaService
│   │   └── common/             # Filters, interceptors, decorators
│   └── prisma/
│       ├── schema.prisma       # Esquema completo
│       └── seed.ts             # Datos realistas (6 meses)
│
├── ai-service/                 # FastAPI + ML
│   └── app/
│       ├── routers/
│       │   ├── analysis.py     # Análisis estadístico
│       │   └── predictions.py  # Regresión lineal / predicción
│       ├── database.py         # SQLAlchemy + pandas
│       └── main.py
│
└── docker-compose.yml
```

---

## Instalación y Ejecución

### Prerrequisitos
- Docker y docker-compose
- Node.js 22+ (para desarrollo local)
- Python 3.12+ (para desarrollo local del AI service)

### Con Docker (recomendado)

```bash
# Clonar e iniciar todos los servicios
docker-compose up --build

# El seed de datos se ejecuta automáticamente
```

Servicios disponibles:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Swagger docs**: http://localhost:3001/api/docs
- **AI Service**: http://localhost:8000/docs
- **PostgreSQL**: localhost:5432

### Desarrollo local

#### Backend

```bash
cd backend
npm install
cp .env.example .env   # Configurar DATABASE_URL
npx prisma migrate dev
npx prisma db seed     # Genera 6 meses de datos realistas
npm run start:dev
```

#### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

#### AI Service

```bash
cd ai-service
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

---

## Credenciales de Demo

```
Email:    demo@smartbiz.ai
Password: password123
```

El seed genera automáticamente:
- 6 meses de ventas con patrones reales (picos de viernes, tendencia creciente)
- 15 productos con categorías y márgenes
- 15 clientes con historial
- ~3.000 transacciones totales
- 5 insights pre-generados

---

## API Endpoints

### Auth
```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
GET  /api/v1/auth/me
```

### Analytics
```
GET /api/v1/analytics/dashboard          # KPIs del mes actual
GET /api/v1/analytics/revenue?period=    # Gráfico de ingresos
GET /api/v1/analytics/top-products       # Top 10 productos
GET /api/v1/analytics/by-day             # Por día de semana
GET /api/v1/analytics/by-hour            # Por hora del día
```

### AI Service
```
POST /analysis/sales-summary             # Análisis estadístico completo
POST /predictions/revenue                # Predicción próximas semanas (ML)
POST /predictions/insights               # Insights generados por ML
```

---

## Funcionalidades

- **Dashboard**: KPIs en tiempo real con comparativa mes anterior
- **Gráficos**: Área, barras, líneas con filtro temporal (7D/30D/1A)
- **Insights IA**: Generación automática de insights basados en datos reales
- **Predicciones**: Regresión polinomial sobre series temporales de ventas
- **Productos**: Gestión completa con control de stock y alertas
- **Ventas**: Historial con filtros, búsqueda y paginación
- **Clientes**: CRM básico con métricas de valor de cliente
- **Auth**: JWT seguro con refresh tokens y protección de rutas

---

## Roadmap

- [ ] Módulo de facturación
- [ ] Exportación de reportes (PDF/Excel)
- [ ] Notificaciones push
- [ ] Multi-negocio por cuenta
- [ ] API pública para integraciones POS
- [ ] Modelos ML más avanzados (LSTM, Prophet)
- [ ] App móvil (React Native)
