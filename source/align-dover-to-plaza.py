#!/usr/bin/env python3
"""Re-centre the existing Dover station on the central green plaza.

This edits model data only: it does not relocate the plaza, rails or other buildings.
Run from anywhere with Python 3; there are no third-party dependencies.
"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
path = ROOT / 'source/surroundings-data.json'
data = json.loads(path.read_text(encoding='utf-8'))
frontage = json.loads((ROOT / 'source/model-data.json').read_text(encoding='utf-8'))['frontage']
vista = next(project for project in data['projects'] if project['key'] == 'vista')
station = vista['station']
previous = station.get('alignment', {})
indices = previous.get('podiumVertexIndices', [0, 1, 2, 3, 4, 13, 14, 15, 16, 17, 18])
if len(indices) < 3 or any(i < 0 or i >= len(vista['podium']) for i in indices):
    raise ValueError('The plaza reference requires at least three valid podium vertex indices.')
polygon = [vista['podium'][i] for i in indices]
closed = polygon[1:] + polygon[:1]
cross = [a[0]*b[1] - b[0]*a[1] for a,b in zip(polygon,closed)]
area2 = sum(cross)
if abs(area2) < 1e-9:
    raise ValueError('The plaza polygon has zero area.')
local = [sum((a[k]+b[k])*c for a,b,c in zip(polygon,closed,cross))/(3*area2) for k in (0,1)]
transform = vista['transform']
angle = math.radians(transform.get('rotation', 0))
scale = transform['metresPerPixel']
world = [transform['offset'][0] + scale*(local[0]*math.cos(angle)-local[1]*math.sin(angle)),
         transform['offset'][1] + scale*(local[0]*math.sin(angle)+local[1]*math.cos(angle))]
axis, normal = frontage['axis'], frontage['outward']
mid = sum(world[i]*axis[i] for i in (0,1))
offset = sum(world[i]*normal[i] for i in (0,1))
length = station['range'][1] - station['range'][0]
if length <= 0:
    raise ValueError('Station range must have positive length.')
original_range = previous.get('previousRange', station['range'][:])
shift = mid - sum(original_range)/2
station['range'] = [mid-length/2, mid+length/2]
station['bridgeTarget'] = local
station['bridgeDeckTop'] = 7.55  # Existing modelled podium roof elevation.
station.pop('labelLocal', None)
station['alignment'] = {
    'method': 'Project the area centroid of the existing central green plaza between Vista 65A and 64A onto the unchanged frontage rail axis.',
    'plazaGeometry': 'Central lobe of project.podium; the long narrow arm underneath Block 64A is excluded.',
    'podiumVertexIndices': indices, 'plazaFootprintLocal': polygon,
    'plazaMidpointLocal': local, 'plazaMidpointWorld': world,
    'midpointStation': mid, 'plazaOffset': offset,
    'previousRange': original_range, 'shiftAlongRailMetres': shift,
    'basis': 'User-requested model alignment, not surveyed station georeferencing.'
}
report = {
    'version': 'dover-plaza-alignment-1.0',
    'removedLabels': ['EAST-WEST LINE VIADUCT', 'COMMONWEALTH AVENUE WEST', 'GHIM MOH LINK · 2 + 2 LANES'],
    'station': station, 'plazaFootprintLocal': polygon,
    'stationMidpointWorld': [axis[i]*mid+normal[i]*frontage['medianOffset'] for i in (0,1)],
    'translationWorld': [axis[i]*shift for i in (0,1)], 'stationLengthUnchanged': length,
    'note': 'Align to the central green plaza lobe between 65A and 64A, not the whole podium including its eastern arm. The modelled plaza, transport corridors and residential geometry are unchanged. The bridge is perpendicular to the rail axis and meets the plaza roof.'
}
# Validate serialization before writing any of the generated files.
pretty = json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + '\n'
script = 'window.UPB_SURROUNDINGS=' + json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + ';\n'
audit = json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False) + '\n'
path.write_text(pretty, encoding='utf-8')
(ROOT/'js/surroundings-data.js').write_text(script, encoding='utf-8')
(ROOT/'source/station-alignment.json').write_text(audit, encoding='utf-8')
print(f'Station shifted {abs(shift):.3f} model metres west along its existing rail axis; length {length:.3f} m unchanged.')
print('Updated source/surroundings-data.json, js/surroundings-data.js and source/station-alignment.json.')
