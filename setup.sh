#!/bin/bash
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# Attempt to pull the llava model via ollama (Assuming ollama is installed and running)
echo "Pulling the llava model via Ollama. Make sure Ollama is running!"
ollama pull llava
