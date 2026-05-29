FROM postgres:15-bookworm

SHELL ["/bin/bash", "-c"]

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3.11 \
    python3.11-venv \
    python3-pip \
    curl \
    gnupg \
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/requirements.txt /app/backend/requirements.txt
RUN cd /app/backend && pip3 install --no-cache-dir -r requirements.txt

COPY backend /app/backend
COPY frontend /app/frontend

RUN cd /app/frontend && npm install

COPY backend/init.sql /docker-entrypoint-initdb.d/init.sql

RUN echo '#!/bin/bash\n\
set -e\n\
\
service postgresql start\n\
\
echo "Waiting for PostgreSQL to be ready..."\n\
until pg_isready -U postgres; do\n\
  sleep 1\n\
done\n\
\
echo "Creating database and user..."\n\
su - postgres -c "psql -c \"CREATE USER budget_user WITH PASSWORD 'budget_password';\"" || true\n\
su - postgres -c "psql -c \"CREATE DATABASE budget_platform OWNER budget_user;\"" || true\n\
su - postgres -c "psql -d budget_platform -c \"GRANT ALL PRIVILEGES ON DATABASE budget_platform TO budget_user;\"" || true\n\
\
echo "Starting PostgreSQL in background..."\n\
su - postgres -c "/usr/lib/postgresql/15/bin/pg_ctl -D /var/lib/postgresql/data -l /var/log/postgresql/postgresql.log start"\n\
\
echo "Starting backend..."\n\
cd /app/backend\n\
export DATABASE_URL="postgresql://budget_user:budget_password@localhost:5432/budget_platform"\n\
export SECRET_KEY="budget_platform_secret_key_change_in_production"\n\
export ALGORITHM="HS256"\n\
export ACCESS_TOKEN_EXPIRE_MINUTES="30"\n\
nohup uvicorn app.main:app --host 127.0.0.1 --port 8000 > /var/log/backend.log 2>&1 &\n\
\
echo "Waiting for backend to be ready..."\n\
sleep 5\n\
\
echo "Starting frontend..."\n\
cd /app/frontend\n\
nohup npm run dev > /var/log/frontend.log 2>&1 &\n\
\
echo "All services started!"\n\
tail -f /dev/null\n' > /start.sh && chmod +x /start.sh

EXPOSE 8000 3000

CMD ["/start.sh"]
