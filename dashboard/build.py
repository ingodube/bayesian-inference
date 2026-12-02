"""Build the sole Plotly visual definitions and a deterministic release manifest."""
import hashlib
import json
import platform
import shutil
import subprocess
from pathlib import Path

import plotly
import plotly.graph_objects as go

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "web/public"


def figure(kind):
    f = go.Figure()
    f.update_layout(
        template="none", paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)",
        font=dict(family="Segoe UI, Arial, sans-serif", size=12, color="#26383d"),
        margin=dict(l=60, r=24, t=26, b=62), height=350,
        hovermode="closest", dragmode="pan", legend=dict(orientation="h", y=-0.22, x=0),
        xaxis=dict(title="Observed value" if kind == "observed" else "Parameter value", showgrid=False, zeroline=False),
        yaxis=dict(title="Density", gridcolor="#e1e6e3", zeroline=False, rangemode="tozero"),
        hoverlabel=dict(bgcolor="#ffffff", font_color="#26383d"),
    )
    if kind in ("observed", "observed_discrete"):
        discrete = kind == "observed_discrete"
        f.update_xaxes(title="Observed value", tickformat=",d" if discrete else ".5~g")
        f.update_yaxes(title="Relative frequency / probability" if discrete else "Density")
        f.add_bar(name="Observed data", x=[], y=[], marker_color="#96b4b1", opacity=0.8,
                  customdata=[], hovertemplate=("Value" if discrete else "Class") + ": %{customdata[0]}<br>Relative frequency: %{customdata[1]:.2%}<extra>Observed data</extra>")
        f.add_scatter(name="Generating distribution", x=[], y=[], mode="markers" if discrete else "lines",
                      line=dict(color="#273f4b", width=2), marker=dict(size=4),
                      hovertemplate="Value: %{x:.5g}<br>" + ("Probability" if discrete else "Density") + ": %{y:.5g}<extra>Generating distribution</extra>")
    else:
        # Reserve a separate bottom region for wrapped legends, including on mobile.
        f.update_layout(height=480, margin=dict(l=55,r=20,t=28,b=125),
                        meta=dict(responsive=dict(narrow=dict(height=620,bottom=225),wide=dict(height=480,bottom=125))),
                        legend=dict(y=0, yref="container", yanchor="bottom", x=0, font_size=11))
        f.update_xaxes(automargin=True, title_standoff=18)
        f.update_yaxes(title="Relative height", range=[0, 1.05], fixedrange=True)
        f.add_scatter(name="Credible interval", x=[], y=[], mode="lines", fill="tozeroy",
                      line=dict(width=0), fillcolor="rgba(21,121,119,0.16)", hoverinfo="skip")
        for name, color, width in [("Prior", "#aa7138", 2.5), ("Posterior", "#087f80", 3)]:
            f.add_scatter(name=name, x=[], y=[], mode="lines", line=dict(color=color, width=width, dash="solid"),
                          hovertemplate="Parameter: %{x:.7g}<br>Relative height: %{y:.4f}<extra>" + name + "</extra>")
    return f.to_plotly_json()


def build():
    PUBLIC.mkdir(parents=True, exist_ok=True)
    figures = {k: figure(k) for k in ["observed", "observed_discrete", "posterior"]}
    figures["markers"] = {}
    for key, color, dash in [("truth", "#798489", "dot"), ("mean", "#195876", "dash"),
                             ("median", "#705891", "dot"), ("mode", "#a05f46", "dashdot")]:
        figures["markers"][key] = go.Scatter(x=[], y=[], mode="lines", line=dict(color=color, width=1.5, dash=dash), hoverinfo="name").to_plotly_json()
    figures["interval_boundary"] = go.Scatter(x=[],y=[],mode="lines",showlegend=False,
        line=dict(color="#087f80",width=1,dash="dot"),hoverinfo="name").to_plotly_json()
    (PUBLIC / "figures.json").write_text(json.dumps(figures, separators=(",", ":")), encoding="utf-8")
    bindings = {
        "observed": {"data.0.x": "x", "data.0.y": "y", "data.0.width": "width", "data.0.customdata": "hover", "data.1.x": "theory_x", "data.1.y": "theory_y"},
        "posterior": {"data.0.x": "shade.x", "data.0.y": "shade.relative_y", "data.1.x": "prior_curve.x", "data.1.y": "prior_curve.relative_y", "data.2.x": "curve.x", "data.2.y": "curve.relative_y"},
    }
    (PUBLIC / "bindings.json").write_text(json.dumps(bindings, indent=2), encoding="utf-8")
    shutil.copyfile(ROOT / "research-pipeline/engine.R", PUBLIC / "engine.R")
    files = {p.name: {"sha256": hashlib.sha256(p.read_bytes()).hexdigest(), "bytes": p.stat().st_size}
             for p in [PUBLIC / "figures.json", PUBLIC / "bindings.json", PUBLIC / "engine.R"]}
    commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip() or "uncommitted"
    r_version = subprocess.run(["Rscript", "--vanilla", "-e", "cat(as.character(getRversion()))"], capture_output=True, text=True, check=True).stdout
    manifest = dict(schema_version=2, commit=commit, python=platform.python_version(), plotly=plotly.__version__,
                    r=r_version, webr="0.6.1", files=files)
    (PUBLIC / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("Built Python Plotly definitions, bindings, R kernel and manifest.")


if __name__ == "__main__":
    build()
