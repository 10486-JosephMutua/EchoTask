#!/bin/bash
echo "Starting VoiceTask AI..."
echo ""

# Start backend
cd backend
if [ ! -d "venv" ]; then
  echo "Creating Python virtualenv..."
  python3 -m venv venv
fi
source venv/bin/activate
pip install -r requirements.txt -q
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "⚠️  Created .env file — please add your GROQ_API_KEY before running"
  exit 1
fi
echo "Starting Flask backend on port 5000..."
python app.py &
BACKEND_PID=$!

# Start frontend
cd ../frontend
npm install --silent
echo "Starting React frontend on port 5173..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ App running at http://localhost:5173"
echo "Press Ctrl+C to stop both servers"

wait $BACKEND_PID $FRONTEND_PID
