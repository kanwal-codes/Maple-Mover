"""
Maple Mover Homepage - Main Entry Point
Simple homepage with two action buttons
"""
import streamlit as st
import streamlit.components.v1 as components
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Page config
st.set_page_config(
    page_title="🍁 Maple Mover - Homepage",
    page_icon="🍁",
    layout="centered",
    initial_sidebar_state="collapsed"
)

# Hide Streamlit default elements
hide_streamlit = """
<style>
    #MainMenu, footer, header {visibility: hidden;}
    .stApp > header {height: 0; padding: 0;}
    .block-container {padding-top: 2rem;}
</style>
"""
st.markdown(hide_streamlit, unsafe_allow_html=True)

# Check if user clicked a button to navigate to transit app
if st.session_state.get("navigate_to_app", False):
    # Redirect to the transit app page
    st.switch_page("pages/2_Transit.py")

# Homepage Content
st.markdown("""
<div style="text-align: center; padding: 3rem 1rem;">
    <div style="margin-bottom: 3rem;">
        <h1 style="font-size: 4rem; color: #1c1b1f; font-weight: 800; margin: 0 0 1rem 0;">
            🍁 Maple Mover
        </h1>
        <p style="font-size: 1.5rem; color: #49454f; margin: 0;">
            Real-time transit information across Toronto
        </p>
    </div>
</div>
""", unsafe_allow_html=True)

# Two main action buttons
col1, col2, col3 = st.columns([1, 2, 1])

with col2:
    st.markdown("<br>", unsafe_allow_html=True)
    
    # Button 1: Use My Location
    if st.button("📍 Use My Location", use_container_width=True, type="primary", key="use_location"):
        # Set flag to trigger location detection in the app
        st.session_state.navigate_to_app = True
        st.session_state.location_requested = True
        st.rerun()
    
    st.markdown("<br>", unsafe_allow_html=True)
    
    # Button 2: Transit Near You
    if st.button("🚌 Transit Near You", use_container_width=True, type="secondary", key="transit_near"):
        # Navigate to app (user can search manually)
        st.session_state.navigate_to_app = True
        st.rerun()

# Footer
st.markdown("""
<div style="text-align: center; margin-top: 4rem; padding: 2rem;">
    <p style="font-size: 0.875rem; color: #49454f; margin: 0;">
        © 2025 Maple Mover • Canadian Transit Information
    </p>
</div>
""", unsafe_allow_html=True)
