"""Home page: the guided story. Run with `streamlit run app.py`."""
from pathlib import Path
import plotly.graph_objects as go
import streamlit as st
from utils import ACCENT, GRAY, SCENARIOS, SOURCE, barh, load_data, style

st.set_page_config(page_title="Robotaxi Crash Explorer", page_icon="🚕", layout="centered")
df = load_data()
known = df.dropna(subset=["injury"])

st.title("What Robotaxi Crashes Can Tell DC")
st.caption("An interactive look at 1,550 crashes reported to the National Highway Traffic Safety Administration")

# ---------- 1. Have you seen one? ----------
st.header("Have you seen a robotaxi?")
photos = [("images/waymo.jpg", "Waymo, Phoenix. Photo credit: [author, license]"),
          ("images/zoox.jpg", "Zoox, Las Vegas. Photo credit: [author, license]"),
          ("images/dc.jpg", "Spotted in Washington, DC. Photo: [your name]")]
for col, (path, caption) in zip(st.columns(len(photos)), photos):
    if Path(path).exists():
        col.image(path, caption=caption, use_container_width=True)
    else:
        col.info(f"Add photo: {path}")

seen = st.radio("Have you ever seen or ridden in a robotaxi?", ["Ridden in one", "Seen one, never ridden", "Never seen one"], index=None)
if seen and seen != "Never seen one":
    st.multiselect("Where?", ["San Francisco", "Los Angeles", "Phoenix", "Austin", "Another city", "Washington, DC"])

# ---------- 2. Why now ----------
st.header("Robotaxis are coming. DC has to decide on what terms.")
st.markdown("Driverless robotaxis now carry paying passengers in 15 U.S. metro areas. DC has only test vehicles. "
            "The DC Council held its first hearing on a bill to authorize commercial service in July 2026, "
            "and a vote is expected this fall.")

# ---------- 3. Guess first, then reveal ----------
st.header("Guess first: what does a typical robotaxi crash look like?")
guess = st.radio("Which kind of crash do you think is most common?", SCENARIOS, index=None)
if st.button("Reveal the answer", disabled=guess is None):
    st.session_state["revealed"] = True
if st.session_state.get("revealed"):
    shares = df["scenario"].value_counts(normalize=True).mul(100).reindex(SCENARIOS)
    st.plotly_chart(barh(shares.values, shares.index, highlight=[SCENARIOS[1]], height=260), use_container_width=True)
    top = shares.idxmax()
    st.success(f"You guessed it: {top.lower()} ({shares.max():.0f}% of crashes)." if guess == top
               else f"Most people guess like you did. In fact, the most common case is: {top.lower()} ({shares.max():.0f}% of crashes).")

# ---------- 4. One real crash ----------
    example = df[(df["sv_state"] == "Stopped or parked") & (df["sv_hit_rear"] == 1)
                 & df["narrative_clean"].str.contains("red light", case=False)].sample(1, random_state=7)
    st.subheader("What one of these crashes looks like")
    st.markdown(f"> {example['narrative_clean'].iloc[0]}")
    st.caption(f"{example['company'].iloc[0]}, {example['City'].iloc[0]}, {example['incident_month'].iloc[0]:%B %Y}")

# ---------- 5. Where the robotaxi was hit ----------
st.header("When stopped, robotaxis are usually hit from behind")
contact = df.groupby("sv_state")[["sv_hit_front", "sv_hit_rear", "sv_hit_side"]].mean().mul(100)
fig = go.Figure([go.Bar(name=state, x=["Front", "Rear", "Side"], y=contact.loc[state], marker_color=color,
                        text=[f"{v:.0f}%" for v in contact.loc[state]], textposition="outside")
                 for state, color in [("Moving", GRAY), ("Stopped or parked", ACCENT)]])
fig = style(fig).update_layout(showlegend=True, legend=dict(orientation="h", y=1.1), barmode="group")
st.plotly_chart(fig.update_yaxes(visible=False), use_container_width=True)
st.caption(SOURCE)

# ---------- 6. Who gets hurt ----------
st.header("Crashes with pedestrians and cyclists are far more likely to injure someone")
inj = known.groupby("crash_partner")["injury"].agg(["mean", "count"]).sort_values("mean", ascending=False)
labels = [f"{name} (n={n})" for name, n in zip(inj.index, inj["count"])]
st.plotly_chart(barh(inj["mean"].mul(100).values, labels, highlight=[l for l in labels if l.startswith("Vulnerable")]),
                use_container_width=True)
st.markdown(f"About {known['injury'].mean():.0%} of all crashes involved an injury.")

# ---------- 7. What the data cannot tell us ----------
st.header("What the data cannot tell us")
c1, c2 = st.columns(2)
c1.metric("Miles traveled reported", "0", help="Without miles traveled, crash counts cannot become crash rates.")
c2.metric("Crashes in snow", f"{df['Weather - Snow'].sum()}", help="Robotaxis mostly operate in warm, dry cities.")
st.markdown("So the data cannot show whether robotaxis are safer than human drivers, or how they would handle a DC winter.")

st.divider()
st.page_link("pages/1_Explore.py", label="Explore the crashes yourself", icon="🔎")
