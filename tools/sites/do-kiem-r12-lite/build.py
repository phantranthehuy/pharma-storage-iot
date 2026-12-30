"""Build the offline R12 Lite guide from the frozen KiCad release."""
import csv
import json
import pathlib
import re
import xml.etree.ElementTree as ET

site = pathlib.Path(__file__).resolve().parent
release = site.parents[2] / 'hardware/pcb'
kicad = release / 'KiCad'
dist = site / 'dist'
base = 'pharma-storage-iot-lite'
documents = [
    ('Linh kiện rời', release / 'QUY_TRINH_DO_LINH_KIEN_ROI_R12_LITE.md'),
    ('PCB & hệ thống', release / 'CHECKLIST_DO_KIEM_PCB_R12_LITE.md'),
    ('Kế hoạch phòng đo', site / 'ke-hoach-ngay-do.md'),
    ('Trình tự hàn và đo', site / 'trinh-tu-han.md'),
]
(dist / 'data.js').write_text('const documents = ' + json.dumps([
    {'name': name, 'text': path.read_text()} for name, path in documents
], ensure_ascii=False) + ';')

sheet_files = {
    'overview': (base, ''),
    '01_Power': ('01_Power', '-ADAPTER AND POWER RAILS'),
    '02_MCU': ('02_MCU', '-ESP32-S3 MICROCONTROLLER'),
    '03_USB': ('03_USB', '-USB-C SERIAL _ JTAG'),
    '04_LTE': ('04_LTE', '-TDM2520 PRO LTE'),
    '05_Sensors': ('05_Sensors', '-SHT30 AND FLOAT INPUTS'),
    '06_Pump': ('06_Pump', '-PUMP, CURRENT SENSE AND BUZZER'),
}
parts = {}
with (kicad / 'BOM_R12_LITE.csv').open(encoding='utf-8-sig') as file:
    for row in csv.DictReader(file):
        parts[row['Reference']] = {
            'value': row['Value'], 'assembly': row['Assembly'], 'sheet': row['Sheet']
        }
parts.update({
    'R509': {'value': '2,2 kΩ', 'assembly': 'OFF', 'sheet': '05_Sensors'},
    'R510': {'value': '10 kΩ', 'assembly': 'OFF', 'sheet': '05_Sensors'},
    'J601-load': {'value': '24 Ω, ≥2 W', 'assembly': 'TEMP'},
})

part_names = {
    'J101': 'Jack nguồn DC 15 V', 'J110': 'Đầu cấp ngoài 15 V',
    'J111': 'Đầu cấp ngoài 6 V', 'J112': 'Đầu cấp ngoài 4,8 V',
    'J113': 'Đầu cấp ngoài 3,3 V', 'J301': 'Cổng USB-C',
    'J401': 'Đầu nối nguồn và UART của carrier LTE',
    'J501': 'Đầu nối cảm biến SHT30', 'J502': 'Đầu nối phao LOW',
    'J503': 'Đầu nối phao MID', 'J504': 'Đầu nối phao HIGH',
    'J601': 'Đầu nối bơm', 'J602': 'Đầu nối còi',
    'J601-load': 'Điện trở công suất giả tải bơm',
    'J801': 'Header đo và bảo trì', 'J802': 'Header GPIO mở rộng',
    'SW201': 'Nút RESET', 'SW202': 'Nút BOOT',
    'F101': 'Cầu chì đầu vào 15 V', 'F401': 'Cầu chì nhánh LTE',
    'F601': 'Cầu chì nhánh bơm',
    'L101': 'Cuộn cảm nguồn 6 V', 'L103': 'Cuộn cảm nguồn 3,3 V',
    'L104': 'Cuộn cảm nguồn 4,8 V',
    'U101': 'IC nguồn hạ áp 6 V', 'U103': 'IC nguồn hạ áp 3,3 V',
    'U104': 'IC nguồn hạ áp 4,8 V', 'U201': 'Module vi điều khiển ESP32-S3',
    'U301': 'IC bảo vệ tĩnh điện cổng USB-C',
    'U401': 'IC đệm Schmitt nhánh UART LTE', 'U403': 'IC ổn áp LDO LTE 3,3 V',
    'U404': 'IC đệm Schmitt nhánh UART LTE',
    'U603': 'IC khuếch đại đo dòng bơm INA180',
    'D101': 'Diode TVS hai chiều bảo vệ đầu vào', 'D102': 'Diode Schottky chống ngược nguồn',
    'D201': 'LED trạng thái', 'D202': 'LED báo nguồn 3,3 V',
    'D601': 'Diode hồi dòng bơm', 'D602': 'Diode bảo vệ nhánh còi',
    'Q301': 'MOSFET kênh P mạch phát hiện VBUS', 'Q302': 'MOSFET kênh N mạch phát hiện VBUS',
    'Q401': 'MOSFET kênh P đóng nguồn LTE', 'Q402': 'MOSFET kênh N điều khiển Q401',
    'Q601': 'MOSFET kênh N đóng cắt bơm', 'Q604': 'MOSFET kênh N đóng cắt còi',
    'R405': 'Điện trở trên đường kéo gate nguồn LTE',
    'R406': 'Điện trở kéo gate Q401 về source',
    'R509': 'Điện trở 2EOL nối tiếp phao', 'R510': 'Điện trở 2EOL song song phao',
    'R610': 'Điện trở shunt đo dòng bơm', 'R613': 'Điện trở lọc tín hiệu dòng bơm',
    'C610': 'Tụ lọc tín hiệu dòng bơm',
    'TP101': 'Điểm đo nguồn vào sau bảo vệ', 'TP102': 'Điểm GND chung',
    'TP103': 'Điểm đo nguồn 6 V', 'TP105': 'Điểm đo nguồn 3,3 V',
    'TP107': 'Điểm đo nguồn 4,8 V', 'TP401': 'Điểm đo nguồn carrier LTE',
    'TP403': 'Điểm đo TX của carrier LTE', 'TP404': 'Điểm đo gate Q401',
    'TP601': 'Điểm đo drain MOSFET bơm', 'TP602': 'Điểm đo gate PWM bơm',
    'TP603': 'Điểm đo tín hiệu dòng bơm thô', 'TP604': 'Điểm đo tín hiệu dòng bơm đã lọc',
    'TP607': 'Điểm đo đầu dương bơm', 'TP608': 'Điểm GND gần bơm',
}
name_groups = {
    'Điện trở hồi tiếp nguồn 6 V': 'R103 R104 R105',
    'Điện trở hồi tiếp nguồn 3,3 V': 'R106 R107',
    'Điện trở hồi tiếp nguồn 4,8 V': 'R108 R109',
    'Điện trở phân áp EN nguồn 6 V': 'R101 R102',
    'Điện trở phân áp EN nguồn 4,8 V': 'R110 R111',
    'Điện trở kéo lên I²C': 'R501 R502',
    'Điện trở kéo lên ngõ phao': 'R503 R505 R507',
    'Điện trở nối tiếp ngõ ADC phao': 'R504 R506 R508',
    'Diode TVS bảo vệ ngõ phao': 'D501 D502 D503',
    'Điện trở nối tiếp gate MOSFET': 'R601 R605',
    'Điện trở kéo gate về GND': 'R602 R606',
    'Điện trở cấu hình CC của USB-C': 'R301 R302',
    'Điện trở nối tiếp đường dữ liệu USB': 'R303 R304',
    'Tụ bootstrap của bộ nguồn': 'C105 C120',
    'Tụ hóa lọc nguồn': 'C101 C401 C601',
    'Jumper chọn nguồn trên bo hoặc nguồn ngoài': 'JP101 JP102 JP103 JP104',
    'Jumper cô lập đường LTE': 'JP401 JP402 JP403',
    'Jumper cấp nguồn bơm': 'JP601',
    'Jumper cấp nguồn còi': 'JP602',
}
for name, refs in name_groups.items():
    part_names.update(dict.fromkeys(refs.split(), name))

prefix_names = {
    'C': 'Tụ điện', 'R': 'Điện trở', 'H': 'Lỗ bắt vít',
}
for ref, part in parts.items():
    part['name'] = part_names.get(ref) or prefix_names[re.match(r'[A-Z]+', ref)[0]]


def position(block):
    match = re.search(r'^\t\t\(at ([-\d.]+) ([-\d.]+)', block, re.M)
    if match:
        return [float(x) for x in match.groups()]

for block in (kicad / f'{base}.kicad_pcb').read_text().split('\n\t(footprint ')[1:]:
    match = re.search(r'^\t\t\(property "Reference" "([^"]+)"', block, re.M)
    if match and match[1] in parts:
        parts[match[1]]['board'] = position(block)

sheets = {}
for sheet, (source, suffix) in sheet_files.items():
    path = dist / 'so-do' / f'{base}{suffix}.svg'
    view_box = re.search(r'viewBox="([^"]+)"', path.read_text())[1]
    sheets[sheet] = {'image': path.name, 'size': [float(v) for v in view_box.split()[2:]]}
    for block in (kicad / f'{source}.kicad_sch').read_text().split('\n\t(symbol\n')[1:]:
        match = re.search(r'^\t\t\(property "Reference" "([^"]+)"', block, re.M)
        if match and match[1] in parts:
            part = parts[match[1]]
            part['schematic'] = position(block)
            label = re.search(r'\(property "Reference" "[^"]+"\s+\(at ([-\d.]+) ([-\d.]+)', block)
            if label:
                part['schematicLabel'] = [float(value) for value in label.groups()]

for net in ET.parse(kicad / 'verification' / 'NETLIST.xml').findall('.//net'):
    for node in net.findall('node'):
        ref = node.get('ref')
        if ref in parts:
            name = net.get('name').rsplit('/', 1)[-1]
            parts[ref].setdefault('pins', {})[node.get('pin')] = name

stage_parts = [
    'H101 H102 H103 H104 J110 J111 J112 J113 R204 C603',
    'J101 JP101 F101 D101 D102 C101 | TP101 TP102',
    'R110 R111 R108 R109 C102 C119 C120 C121 C122 C123 L104 U104 JP103 | TP107 TP102',
    'R106 R107 C115 C117 C118 L103 U103 JP104 | TP105 TP107 TP102 J113',
    'R101 R102 R103 R104 R105 C103 C104 C105 C106 C107 C108 L101 U101 JP102 | TP103 TP101 TP102 TP105 TP107',
    'R201 R202 R203 R205 R211 R212 C201 C202 C203 D201 D202 U201 SW201 SW202 J801 J802 R301 R302 R303 R304 R305 R306 R307 C301 C302 U301 Q301 Q302 J301 | TP105 TP102 JP104 J113',
    'R501 R502 R503 R504 R505 R506 R507 R508 C501 C502 C503 C504 C505 D501 D502 D503 J501 J502 J503 J504 | R509 R510 J801 TP102',
    'R601 R602 R605 R606 R610 R613 C601 C602 C604 C605 C608 C610 D601 D602 Q601 Q604 U603 F601 J601 J602 JP601 JP602 | TP601 TP602 TP603 TP604 TP607 TP608 J601-load',
    'R401 R404 R405 R406 R407 R408 R409 C401 C402 C403 C404 C405 C406 C407 C408 C409 Q401 Q402 U401 U403 U404 F401 J401 JP401 JP402 JP403 | TP103 TP401 TP403 TP404 TP102',
    'TP101 TP103 TP105 TP107 TP401 TP607 TP608 J401 J601',
]
stages = []
installed = []
for step, listed in enumerate(stage_parts):
    fit, _, probe = listed.partition('|')
    paths = fit.split()
    stages.append({'parts': paths, 'probe': probe.split()})
    if 1 <= step <= 8:
        installed.extend(paths)
    assert all(ref in parts for ref in paths + probe.split()), listed

expected = {ref for ref, part in parts.items() if part['assembly'] in {'FIT', 'OPEN'} and not ref.startswith('TP')}
assert set(installed) == expected and len(installed) == len(expected), sorted(expected ^ set(installed))
assert all(part.get('board') or part['assembly'] in {'OFF', 'TEMP'} for part in parts.values())
(dist / 'assembly-data.js').write_text(
    'const assemblyData = ' + json.dumps({'parts': parts, 'sheets': sheets, 'stages': stages}, ensure_ascii=False) + ';'
)
