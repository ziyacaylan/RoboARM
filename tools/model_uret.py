"""SolidWorks montajından (STEP) uygulamanın 3B modelini üretir.

Kullanım (FreeCAD gerekir):
  MONTAJ=~/Desktop/SolidPart/montaj.STEP CIKTI=src/constants/armModel.ts \
    /Applications/FreeCAD.app/Contents/Resources/bin/freecadcmd tools/model_uret.py

Eklem eksenleri src/lib/armPose.ts içindedir; montajda parçaların yeri ya da
duruş açıları değişirse oradaki sayılar da güncellenmelidir.
"""
import base64, os, struct
import FreeCAD, Import, MeshPart

SRC = os.path.expanduser(os.environ['MONTAJ'])
OUT = os.environ['CIKTI']
SCALE = 0.02  # int16 birimi başına mm

# parça adı -> (hareket grubu, renk). Listede olmayan parçalar (kutu içindekiler) atlanır.
ORANGE, BODY, SERVO, METAL, WHITE = 'orange', 'body', 'servo', 'metal', 'white'
def group_of(name):
    table = [
        ('kasa', 'base', BODY), ('ayak', 'base', ORANGE), ('taban', 'base', BODY),
        ('mafsal_1', 'turret', ORANGE), ('mafsal_kapak', 'turret', BODY), ('MG996', 'turret', SERVO),
        ('kol-1', 'upper', ORANGE),
        ('kol-2_1', 'fore', ORANGE), ('MG997', 'fore', SERVO), ('MG90', 'fore', SERVO),
        ('kol-2_2', 'roll', ORANGE), ('MG998', 'roll', SERVO), ('mafsal_mg90', 'roll', WHITE),
        ('gripper_first_link', 'hand', ORANGE), ('SG90_mafsal', 'gearR', WHITE), ('SG90', 'hand', SERVO),
        ('mafsal_mg001', 'hand', WHITE),
        ('gear_right', 'gearR', METAL), ('gear_left', 'gearL', METAL),
        ('connecting_link_somunlu001', 'linkR', METAL), ('connecting_link_somunlu', 'linkL', METAL),
        ('connecting_link001', 'linkL', METAL), ('connecting_link', 'linkR', METAL),
        ('skac_right', 'clawR', WHITE), ('skac_left', 'clawL', WHITE),
    ]
    for key, group, color in table:
        if key in name:
            return group, color
    return None

doc = FreeCAD.newDocument('m')
Import.insert(SRC, doc.Name)

meshes = {}
for obj in doc.Objects:
    if obj.TypeId != 'Part::Feature':
        continue
    found = group_of(obj.Label)
    if not found:
        continue
    shape = obj.Shape.copy()
    shape.Placement = obj.getGlobalPlacement()
    mesh = MeshPart.meshFromShape(Shape=shape, LinearDeflection=0.6, AngularDeflection=0.6, Relative=False)
    points, facets = mesh.Topology
    verts, tris = meshes.setdefault(found, ([], []))
    base = len(verts)
    verts.extend((p.x, p.y, p.z) for p in points)
    tris.extend((a + base, b + base, c + base) for a, b, c in facets)

lines, total = [], 0
for (group, color), (verts, tris) in meshes.items():
    # 16 bit indeks sınırı için büyük grupları böl
    start = 0
    while start < len(tris):
        remap, pos, idx = {}, [], []
        while start < len(tris) and len(remap) <= 65532:
            for v in tris[start]:
                if v not in remap:
                    remap[v] = len(remap)
                    pos.extend(int(round(c / SCALE)) for c in verts[v])
                idx.append(remap[v])
            start += 1
        p = base64.b64encode(struct.pack('<%dh' % len(pos), *pos)).decode()
        i = base64.b64encode(struct.pack('<%dH' % len(idx), *idx)).decode()
        lines.append("  { group: '%s', color: '%s', positions: '%s', indices: '%s' }," % (group, color, p, i))
        total += len(idx) // 3

with open(OUT, 'w', encoding='utf-8') as f:
    f.write('// tools/model_uret.py tarafından üretildi; elle düzenlemeyin.\n')
    f.write("import type { ArmGroup, ArmColor } from '@/lib/armPose';\n\n")
    f.write('export const MODEL_SCALE = %s;\n\n' % SCALE)
    f.write('export const ARM_MESHES: { group: ArmGroup; color: ArmColor; positions: string; indices: string }[] = [\n')
    f.write('\n'.join(lines) + '\n];\n')
print('TRIANGLES', total, os.path.getsize(OUT))
