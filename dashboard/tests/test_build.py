import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'web/public'


def test_manifest_verifies_published_statistical_kernel_and_python_assets():
    manifest = json.loads((PUBLIC / 'manifest.json').read_text())
    for name, metadata in manifest['files'].items():
        data = (PUBLIC / name).read_bytes()
        assert len(data) == metadata['bytes']
        assert hashlib.sha256(data).hexdigest() == metadata['sha256']
    assert (PUBLIC / 'engine.R').read_bytes() == (ROOT / 'research-pipeline/engine.R').read_bytes()
    assert b'\r' not in (PUBLIC / 'engine.R').read_bytes(), 'webR parses the kernel as an LF-delimited source string'


def test_plotly_contract_contains_visuals_and_explicit_bindings():
    figures = json.loads((PUBLIC / 'figures.json').read_text())
    bindings = json.loads((PUBLIC / 'bindings.json').read_text())
    assert [trace['name'] for trace in figures['posterior']['data']] == ['Credible interval', 'Prior', 'Posterior']
    assert figures['posterior']['data'][1]['line']['dash'] == 'solid'
    assert figures['observed']['layout']['dragmode'] == figures['posterior']['layout']['dragmode'] == 'pan'
    assert figures['posterior']['layout']['legend']['yref'] == 'container'
    assert figures['posterior']['layout']['legend']['yanchor'] == 'bottom'
    assert bindings['posterior']['data.2.y'] == 'curve.relative_y'
    assert set(figures['markers']) == {'truth', 'mean', 'median', 'mode'}
    assert 'interval_boundary' not in figures
    assert len({v['line']['color'] for v in figures['markers'].values()}) == 4
    assert len({v['line']['dash'] for v in figures['markers'].values()}) == 4


def test_relative_height_and_observed_hover_contract():
    figures = json.loads((PUBLIC / 'figures.json').read_text())
    assert figures['posterior']['layout']['yaxis']['title']['text'] == 'Density'
    assert figures['posterior']['layout']['yaxis']['fixedrange']
    assert 'Class:' in figures['observed']['data'][0]['hovertemplate']
    assert 'customdata[1]' in figures['observed']['data'][0]['hovertemplate']
    assert 'Value:' in figures['observed_discrete']['data'][0]['hovertemplate']
    assert 'Absolute frequency: %{customdata[2]:,d}' in figures['observed_discrete']['data'][0]['hovertemplate']
    assert figures['observed_discrete']['layout']['yaxis']['title']['text'] == 'Relative frequency'
    for kind in ['observed', 'observed_discrete']:
        assert len(figures[kind]['data']) == 1
        assert figures[kind]['data'][0]['type'] == 'bar'
    bindings = json.loads((PUBLIC / 'bindings.json').read_text())
    assert all(path.startswith('data.0.') for path in bindings['observed'])
