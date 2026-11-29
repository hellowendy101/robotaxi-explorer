"""Robotaxi Crash Explorer: filter 1,550 NHTSA robotaxi crash reports and read the narratives behind them."""
import html
import re
import pandas as pd
import plotly.graph_objects as go
import streamlit as st

STORY_URL = "https://hellowendy101.github.io/robotaxi-story/"
INK, BLUE, MUTED, PAPER = "#1b1b19", "#2a78d6", "#6b6a64", "#f7f5ef"
st.set_page_config(page_title="Robotaxi Crash Explorer", layout="wide")

# same look as the web story: paper background, highway-sign headings, typewriter labels
st.markdown("""<style>
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=Overpass:wght@700;900&display=swap');
.stApp { background: #f7f5ef; }
[data-testid="stSidebar"] { background: #efece3; border-right: 2px solid #1b1b19; }
h1, h2, h3 { font-family: Overpass, sans-serif !important; color: #1b1b19 !important; }
h1 { font-weight: 900 !important; }
.tag { font-family: 'IBM Plex Mono', monospace; font-size: .75rem; letter-spacing: .06em; text-transform: uppercase; color: #6b6a64; }
.quote { font-family: 'IBM Plex Mono', monospace; font-size: .85rem; line-height: 1.6; border-left: 3px solid #f2c230; padding-left: 14px; }
[data-testid="stMetricValue"] { font-family: Overpass, sans-serif; font-weight: 900; }
</style>""", unsafe_allow_html=True)

# company sign-off sentences add nothing for readers; redaction markers become [redacted]
BOILERPLATE = [r"[^.\n]*is reporting this (?:crash|event) under.*$", r"This updated report does not report a new incident.*?publicly available\.?"]


def clean(text):
    """Remove company boilerplate and show redactions as [redacted]."""
    text = str(text)
    for pattern in BOILERPLATE:
        text = re.sub(pattern, "", text, flags=re.DOTALL)
    return re.sub(r"\[XXX\]|\[[A-Z ,]+\]", "[redacted]", text).strip()


@st.cache_data
def load():
    """Cleaned crash data, narratives and each crash's main topic from the structural topic model."""
    crashes = pd.read_csv("crashes_structured.csv", parse_dates=["incident_month"])
    narratives = pd.read_csv("crashes_narratives.csv", usecols=["Report ID", "Narrative"])
    topics = pd.read_csv("crash_topics.csv", usecols=["Report ID", "main_topic"])
    df = crashes.merge(narratives, on="Report ID", how="left").merge(topics, on="Report ID", how="left")
    df["Crash scenario"] = df["main_topic"].fillna("Not modeled (injury unknown)")
    df["Injury"] = df["injury"].map({1: "Injury", 0: "No injury"}).fillna("Unknown")
    df["narrative"] = df["Narrative"].apply(clean)
    return df


df = load()
total = len(df)

# ---------- header ----------
st.markdown('<p class="tag">NHTSA Standing General Order · ADS incident reports · June 2025 to September 2026</p>', unsafe_allow_html=True)
st.title("Robotaxi Crash Explorer")
st.markdown(f"Filter {total:,} robotaxi crash reports and read what the companies wrote. Part of [Driverless, Not Crashless]({STORY_URL}).")

# ---------- filters (empty = all) ----------
st.sidebar.markdown("### Filters")
filters = {"Crash scenario": "Crash scenario (topic model)", "State": "State", "company": "Company", "crash_partner": "What the robotaxi hit",
           "sv_state": "Robotaxi moving or stopped", "weather_condition": "Weather", "Injury": "Injury"}
view = df
for col, label in filters.items():
    picked = st.sidebar.multiselect(label, sorted(df[col].dropna().astype(str).unique()))
    if picked:
        view = view[view[col].astype(str).isin(picked)]
st.sidebar.caption("Leave a filter empty to include everything. Crash scenario comes from a structural topic model of the narratives; 25 crashes with unknown injury were not modeled.")
if view.empty:
    st.warning("No crashes match these filters. Try removing one.")
    st.stop()

# ---------- headline numbers, compared with all crashes ----------
stopped_all, injury_all = (df["sv_state"] == "Stopped or parked").mean() * 100, df["injury"].mean() * 100
stopped, injury = (view["sv_state"] == "Stopped or parked").mean() * 100, view["injury"].mean() * 100
c1, c2, c3 = st.columns(3)
c1.metric("Crashes", f"{len(view):,}", f"of {total:,}", delta_color="off")
c2.metric("Robotaxi stopped or parked", f"{stopped:.0f}%", f"{stopped - stopped_all:+.0f} pts vs. all", delta_color="off")
c3.metric("Someone injured", f"{injury:.0f}%" if view["injury"].notna().any() else "n/a",
          f"{injury - injury_all:+.0f} pts vs. all" if view["injury"].notna().any() else None, delta_color="off")

left, right = st.columns([1.1, 1])
# ---------- crash scenarios in the current selection ----------
with left:
    st.subheader("Crash scenarios in this selection")
    counts = view["Crash scenario"].value_counts().sort_values()
    fig = go.Figure(go.Bar(x=counts.values, y=counts.index, orientation="h", marker_color=BLUE, text=counts.values, textposition="outside",
                           hovertemplate="%{y}: %{x} crashes<extra></extra>"))
    fig.update_layout(height=40 + 34 * len(counts), margin=dict(l=0, r=30, t=10, b=10), plot_bgcolor=PAPER, paper_bgcolor=PAPER,
                      font=dict(color=INK, size=13), xaxis=dict(visible=False, range=[0, counts.max() * 1.18]), yaxis=dict(color=INK))
    st.plotly_chart(fig, width="stretch", config={"displayModeBar": False})

# ---------- one real report ----------
with right:
    st.subheader("Read a real report")
    if st.button("Show another report") or st.session_state.get("crash_id") not in view.index:
        st.session_state["crash_id"] = view.sample(1).index[0]
    crash = view.loc[st.session_state["crash_id"]]
    with st.container(border=True):
        st.markdown(f'<p class="tag">{crash["company"]} · {crash["City"]}, {crash["State"]} · {crash["incident_month"]:%B %Y}</p>', unsafe_allow_html=True)
        st.markdown(f"**{crash['Crash scenario']}** · robotaxi {str(crash['sv_state']).lower()} · hit: {crash['Crash With']} · {crash['Injury'].lower()}")
        st.markdown(f'<p class="quote">{html.escape(crash["narrative"]).replace("$", "&#36;")}</p>', unsafe_allow_html=True)   # escape so the text shows as written

# ---------- the full list ----------
st.subheader("All matching crashes")
cols = {"incident_month": "Month", "company": "Company", "City": "City", "State": "State", "Crash scenario": "Crash scenario",
        "SV Pre-Crash Movement": "Robotaxi movement", "Crash With": "Hit", "Highest Injury Severity Alleged": "Injury severity"}
table = view[list(cols)].rename(columns=cols).sort_values("Month", ascending=False)
table["Month"] = table["Month"].dt.strftime("%Y-%m")
st.dataframe(table, hide_index=True, width="stretch")
st.caption("Source: NHTSA Standing General Order on Crash Reporting, ADS incident reports, deduplicated to one row per crash. Reports are written by the companies; injuries are alleged.")
