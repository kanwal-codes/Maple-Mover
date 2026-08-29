"""
Transit App Page - Runs the main MapleMover app
"""
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Import and run the main app
from src.app import MapleMoverApp

# Run the app
app = MapleMoverApp()
app.run()
