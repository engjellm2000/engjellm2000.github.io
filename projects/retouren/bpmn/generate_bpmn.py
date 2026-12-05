"""
Erzeugt aus einem Prozessmodell beides:
  - BPMN 2.0 XML (ist.bpmn, soll.bpmn) -> öffnen mit Camunda Modeler oder bpmn.io
  - SVG-Darstellung (ist.svg, soll.svg) für die Website
So bleiben Datei und Abbildung garantiert identisch.
"""
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).parent

COL_W, LANE_H = 140, 130
POOL_LABEL_W, LANE_LABEL_W = 34, 34
X0 = POOL_LABEL_W + LANE_LABEL_W + 10
TASK_W, TASK_H = 112, 66
EVENT_R, GW = 18, 46
FONT = "Segoe UI, -apple-system, Helvetica, Arial, sans-serif"


def center(node, lanes):
    li = [l[0] for l in lanes].index(node["lane"])
    return X0 + node["col"] * COL_W + COL_W / 2, li * LANE_H + LANE_H / 2


def bounds(node, lanes):
    cx, cy = center(node, lanes)
    t = node["type"]
    if t in ("task", "user", "service"):
        return cx - TASK_W / 2, cy - TASK_H / 2, TASK_W, TASK_H
    if t == "gateway":
        return cx - GW / 2, cy - GW / 2, GW, GW
    if t == "annotation":
        return cx - 60, cy - 26, 120, 52
    return cx - EVENT_R, cy - EVENT_R, EVENT_R * 2, EVENT_R * 2


def route(src, tgt, flow, lanes):
    sx, sy, sw, sh = bounds(src, lanes)
    tx, ty, tw, th = bounds(tgt, lanes)
    scx, scy = sx + sw / 2, sy + sh / 2
    tcx, tcy = tx + tw / 2, ty + th / 2
    if abs(scy - tcy) < 1:  # same lane
        return [(sx + sw, scy), (tx, tcy)]
    if flow.get("exit") == "vertical":  # leave a gateway through its top/bottom vertex
        start = (scx, sy if tcy < scy else sy + sh)
        if abs(scx - tcx) < 1:
            return [start, (tcx, ty + th if tcy < scy else ty)]
        return [start, (scx, tcy), (tx, tcy)]
    if abs(scx - tcx) < 1:  # straight down/up in the same column
        return [(scx, sy + sh if tcy > scy else sy), (tcx, ty if tcy > scy else ty + th)]
    bend = tx - 16
    return [(sx + sw, scy), (bend, scy), (bend, tcy), (tx, tcy)]


# ------------------------------------------------------------------ SVG ---
def wrap(label):
    return label.split("\n")


def svg_text(x, y, label, size=12, weight=500, fill="#1d2130", anchor="middle"):
    lines = wrap(label)
    lh = size * 1.25
    y0 = y - (len(lines) - 1) * lh / 2 + size * 0.35
    out = [f'<text x="{x:.1f}" y="{y0:.1f}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">']
    for i, line in enumerate(lines):
        out.append(f'<tspan x="{x:.1f}" dy="{0 if i == 0 else lh:.1f}">{escape(line)}</tspan>')
    out.append("</text>")
    return "".join(out)


def gear(x, y):
    return (f'<g transform="translate({x},{y})" fill="none" stroke="#5a6072" stroke-width="1.3">'
            '<circle r="3.2"/><path d="M0-7v2.4M0 4.6V7M-7 0h2.4M4.6 0H7M-4.9-4.9l1.7 1.7M3.2 3.2l1.7 1.7M-4.9 4.9l1.7-1.7M3.2-3.2l1.7-1.7"/></g>')


def person(x, y):
    return (f'<g transform="translate({x},{y})" fill="none" stroke="#5a6072" stroke-width="1.3">'
            '<circle cy="-3" r="3"/><path d="M-6 6c0-4 2.7-6 6-6s6 2 6 6"/></g>')


def render_svg(model):
    lanes, nodes, flows = model["lanes"], model["nodes"], model["flows"]
    ncols = max(n["col"] for n in nodes) + 1
    W = X0 + ncols * COL_W + 20
    H = len(lanes) * LANE_H
    by_id = {n["id"]: n for n in nodes}
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 {W + 2} {H + 2}" width="{W + 2}" height="{H + 2}">',
         '<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#5a6072"/></marker></defs>',
         f'<rect x="0" y="0" width="{W}" height="{H}" fill="#ffffff" stroke="#1d2130" stroke-width="1.2"/>',
         f'<line x1="{POOL_LABEL_W}" y1="0" x2="{POOL_LABEL_W}" y2="{H}" stroke="#1d2130" stroke-width="1.2"/>']
    s.append(f'<text transform="translate({POOL_LABEL_W / 2 + 5},{H / 2}) rotate(-90)" font-family="{FONT}" font-size="13" font-weight="700" fill="#0b0d12" text-anchor="middle">{escape(model["pool"])}</text>')
    for i, (lid, lname) in enumerate(lanes):
        y = i * LANE_H
        if i:
            s.append(f'<line x1="{POOL_LABEL_W}" y1="{y}" x2="{W}" y2="{y}" stroke="#cfd3dc"/>')
        s.append(f'<rect x="{POOL_LABEL_W}" y="{y}" width="{LANE_LABEL_W}" height="{LANE_H}" fill="#f6f7f9"/>')
        s.append(f'<line x1="{POOL_LABEL_W + LANE_LABEL_W}" y1="{y}" x2="{POOL_LABEL_W + LANE_LABEL_W}" y2="{y + LANE_H}" stroke="#cfd3dc"/>')
        s.append(f'<text transform="translate({POOL_LABEL_W + LANE_LABEL_W / 2 + 4},{y + LANE_H / 2}) rotate(-90)" font-family="{FONT}" font-size="11.5" font-weight="600" fill="#1d2130" text-anchor="middle">{escape(lname)}</text>')

    for f in flows:
        pts = route(by_id[f["from"]], by_id[f["to"]], f, lanes)
        d = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)
        s.append(f'<path d="{d}" fill="none" stroke="#5a6072" stroke-width="1.4" marker-end="url(#a)"/>')
        if f.get("label"):
            (x1, y1), (x2, y2) = pts[0], pts[1]
            if abs(y1 - y2) < 1:
                s.append(svg_text(x1 + 8, y1 - 9, f["label"], 11, 600, "#5a6072", "start"))
            else:
                s.append(svg_text(x1 + 7, (y1 + y2) / 2 if abs(y2 - y1) < 60 else y1 + (14 if y2 > y1 else -14), f["label"], 11, 600, "#5a6072", "start"))

    for n in nodes:
        x, y, w, h = bounds(n, lanes)
        cx, cy = x + w / 2, y + h / 2
        t = n["type"]
        if t in ("task", "user", "service"):
            fill = "#eef1fd" if n.get("new") else "#ffffff"
            stroke = "#2346e0" if n.get("new") else "#1d2130"
            s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9" fill="{fill}" stroke="{stroke}" stroke-width="1.3"/>')
            if t == "service":
                s.append(gear(x + 11, y + 11))
            elif t == "user":
                s.append(person(x + 11, y + 12))
            s.append(svg_text(cx, cy + 3, n["label"], 11.5, 500))
        elif t == "gateway":
            s.append(f'<path d="M{cx} {y} L{x + w} {cy} L{cx} {y + h} L{x} {cy} Z" fill="#ffffff" stroke="#1d2130" stroke-width="1.3"/>')
            s.append(f'<path d="M{cx - 8} {cy - 8} L{cx + 8} {cy + 8} M{cx + 8} {cy - 8} L{cx - 8} {cy + 8}" stroke="#1d2130" stroke-width="2.4" stroke-linecap="round"/>')
            ly = y + h + 16 if n.get("label_below") else y - 18
            s.append(svg_text(cx, ly, n["label"], 11, 500, "#1d2130"))
        elif t == "annotation":
            s.append(f'<path d="M{x + 14} {y} H{x} V{y + h} H{x + 14}" fill="none" stroke="#5a6072" stroke-width="1.3"/>')
            s.append(svg_text(x + 8, cy, n["label"], 11, 500, "#1d2130", "start"))
        else:
            sw = {"start": 1.4, "end": 3.6}.get(t, 1.4)
            s.append(f'<circle cx="{cx}" cy="{cy}" r="{EVENT_R}" fill="#ffffff" stroke="#1d2130" stroke-width="{sw}"/>')
            if t in ("timer", "message"):
                s.append(f'<circle cx="{cx}" cy="{cy}" r="{EVENT_R - 3.5}" fill="none" stroke="#1d2130" stroke-width="1.2"/>')
            if t == "timer":
                s.append(f'<circle cx="{cx}" cy="{cy}" r="9" fill="none" stroke="#1d2130" stroke-width="1.2"/><path d="M{cx} {cy - 6} V{cy} L{cx + 4} {cy + 3}" stroke="#1d2130" stroke-width="1.3" fill="none"/>')
            if t == "message":
                s.append(f'<rect x="{cx - 8}" y="{cy - 5.5}" width="16" height="11" rx="1" fill="none" stroke="#1d2130" stroke-width="1.2"/><path d="M{cx - 8} {cy - 5} L{cx} {cy + 1} L{cx + 8} {cy - 5}" fill="none" stroke="#1d2130" stroke-width="1.2"/>')
            s.append(svg_text(cx, cy + EVENT_R + 17, n["label"], 11, 500, "#1d2130"))
        if n.get("mark"):
            mx, my = (x + w - 4, y + 4) if t in ("task", "user", "service", "annotation") else (cx + EVENT_R - 2, cy - EVENT_R + 2)
            color = "#d03b3b" if model["mark_kind"] == "pain" else "#2346e0"
            s.append(f'<circle cx="{mx}" cy="{my}" r="10.5" fill="{color}" stroke="#ffffff" stroke-width="2"/>')
            s.append(f'<text x="{mx}" y="{my + 4}" font-family="{FONT}" font-size="11.5" font-weight="700" fill="#ffffff" text-anchor="middle">{n["mark"]}</text>')
    s.append("</svg>")
    return "\n".join(s)


# ----------------------------------------------------------------- BPMN ---
BPMN_TAG = {"start": "startEvent", "end": "endEvent", "task": "task", "user": "userTask", "service": "serviceTask",
            "gateway": "exclusiveGateway", "timer": "intermediateCatchEvent", "message": "intermediateCatchEvent"}


def render_bpmn(model, pid):
    lanes, nodes, flows = model["lanes"], model["nodes"], model["flows"]
    by_id = {n["id"]: n for n in nodes}
    ncols = max(n["col"] for n in nodes) + 1
    W = X0 + ncols * COL_W + 20
    flow_nodes = [n for n in nodes if n["type"] != "annotation"]
    incoming = {n["id"]: [] for n in nodes}
    outgoing = {n["id"]: [] for n in nodes}
    for i, f in enumerate(flows):
        f["id"] = f"Flow_{i + 1}"
        outgoing[f["from"]].append(f["id"])
        incoming[f["to"]].append(f["id"])

    x = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" '
         'xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" '
         f'id="Definitions_{pid}" targetNamespace="https://engjellm2000.github.io/projects/retouren" exporter="generate_bpmn.py" exporterVersion="1.0">',
         f'  <bpmn:collaboration id="Collab_{pid}"><bpmn:participant id="Pool_{pid}" name="{escape(model["pool"])}" processRef="Process_{pid}" /></bpmn:collaboration>',
         f'  <bpmn:process id="Process_{pid}" name="{escape(model["title"])}" isExecutable="false">',
         f'    <bpmn:laneSet id="LaneSet_{pid}">']
    for lid, lname in lanes:
        x.append(f'      <bpmn:lane id="Lane_{lid}" name="{escape(lname)}">')
        for n in flow_nodes:
            if n["lane"] == lid:
                x.append(f'        <bpmn:flowNodeRef>{n["id"]}</bpmn:flowNodeRef>')
        x.append("      </bpmn:lane>")
    x.append("    </bpmn:laneSet>")
    for n in flow_nodes:
        tag = BPMN_TAG[n["type"]]
        x.append(f'    <bpmn:{tag} id="{n["id"]}" name="{escape(n["label"].replace(chr(10), " "))}">')
        for fid in incoming[n["id"]]:
            x.append(f"      <bpmn:incoming>{fid}</bpmn:incoming>")
        for fid in outgoing[n["id"]]:
            x.append(f"      <bpmn:outgoing>{fid}</bpmn:outgoing>")
        if n["type"] == "timer":
            x.append(f'      <bpmn:timerEventDefinition id="Timer_{n["id"]}"><bpmn:timeCycle>{escape(n.get("cycle", ""))}</bpmn:timeCycle></bpmn:timerEventDefinition>')
        if n["type"] == "message":
            x.append(f'      <bpmn:messageEventDefinition id="Msg_{n["id"]}" />')
        x.append(f"    </bpmn:{tag}>")
    for f in flows:
        name = f' name="{escape(f["label"])}"' if f.get("label") else ""
        x.append(f'    <bpmn:sequenceFlow id="{f["id"]}"{name} sourceRef="{f["from"]}" targetRef="{f["to"]}" />')
    for n in nodes:
        if n["type"] == "annotation" or n.get("note"):
            aid = f'Note_{n["id"]}'
            text = n["label"] if n["type"] == "annotation" else n["note"]
            x.append(f'    <bpmn:textAnnotation id="{aid}"><bpmn:text>{escape(text.replace(chr(10), " "))}</bpmn:text></bpmn:textAnnotation>')
            if n["type"] != "annotation":
                x.append(f'    <bpmn:association id="Assoc_{n["id"]}" sourceRef="{n["id"]}" targetRef="{aid}" />')
    x.append("  </bpmn:process>")

    x.append(f'  <bpmndi:BPMNDiagram id="Diagram_{pid}"><bpmndi:BPMNPlane id="Plane_{pid}" bpmnElement="Collab_{pid}">')
    x.append(f'    <bpmndi:BPMNShape id="Pool_{pid}_di" bpmnElement="Pool_{pid}" isHorizontal="true"><dc:Bounds x="0" y="0" width="{W}" height="{len(lanes) * LANE_H}" /></bpmndi:BPMNShape>')
    for i, (lid, _) in enumerate(lanes):
        x.append(f'    <bpmndi:BPMNShape id="Lane_{lid}_di" bpmnElement="Lane_{lid}" isHorizontal="true"><dc:Bounds x="{POOL_LABEL_W}" y="{i * LANE_H}" width="{W - POOL_LABEL_W}" height="{LANE_H}" /></bpmndi:BPMNShape>')
    for n in nodes:
        bx, by, bw, bh = bounds(n, lanes)
        if n["type"] == "annotation":
            x.append(f'    <bpmndi:BPMNShape id="Note_{n["id"]}_di" bpmnElement="Note_{n["id"]}"><dc:Bounds x="{bx:.0f}" y="{by:.0f}" width="{bw:.0f}" height="{bh:.0f}" /></bpmndi:BPMNShape>')
            continue
        marker = ' isMarkerVisible="true"' if n["type"] == "gateway" else ""
        x.append(f'    <bpmndi:BPMNShape id="{n["id"]}_di" bpmnElement="{n["id"]}"{marker}><dc:Bounds x="{bx:.0f}" y="{by:.0f}" width="{bw:.0f}" height="{bh:.0f}" /></bpmndi:BPMNShape>')
        if n.get("note"):
            x.append(f'    <bpmndi:BPMNShape id="Note_{n["id"]}_di" bpmnElement="Note_{n["id"]}"><dc:Bounds x="{bx:.0f}" y="{by + bh + 30:.0f}" width="150" height="40" /></bpmndi:BPMNShape>')
            x.append(f'    <bpmndi:BPMNEdge id="Assoc_{n["id"]}_di" bpmnElement="Assoc_{n["id"]}"><di:waypoint x="{bx + bw / 2:.0f}" y="{by + bh:.0f}" /><di:waypoint x="{bx + bw / 2:.0f}" y="{by + bh + 30:.0f}" /></bpmndi:BPMNEdge>')
    for f in flows:
        pts = route(by_id[f["from"]], by_id[f["to"]], f, lanes)
        wps = "".join(f'<di:waypoint x="{px:.0f}" y="{py:.0f}" />' for px, py in pts)
        x.append(f'    <bpmndi:BPMNEdge id="{f["id"]}_di" bpmnElement="{f["id"]}">{wps}</bpmndi:BPMNEdge>')
    x.append("  </bpmndi:BPMNPlane></bpmndi:BPMNDiagram>")
    x.append("</bpmn:definitions>")
    return "\n".join(x)


# --------------------------------------------------------------- Modelle ---
IST = {
    "title": "Retourenprozess IST", "pool": "Hauswerk Versand GmbH (fiktiv) · IST", "mark_kind": "pain",
    "lanes": [("kunde", "Kunde"), ("ks", "Kundenservice"), ("lager", "Lager / Retouren"), ("bh", "Buchhaltung")],
    "nodes": [
        {"id": "I_start", "type": "start", "lane": "kunde", "col": 0, "label": "Rückgabe\ngewünscht"},
        {"id": "I_mail", "type": "task", "lane": "kunde", "col": 1, "label": "Retoure per\nE-Mail anfragen"},
        {"id": "I_check", "type": "user", "lane": "ks", "col": 2, "label": "E-Mail lesen,\nBestellung suchen", "mark": 1, "note": "Ø 2,3 Tage bis zum Label"},
        {"id": "I_label", "type": "user", "lane": "ks", "col": 3, "label": "Retourenschein\nals PDF senden"},
        {"id": "I_ship", "type": "task", "lane": "kunde", "col": 4, "label": "Label drucken,\nPaket versenden"},
        {"id": "I_recv", "type": "message", "lane": "lager", "col": 5, "label": "Paket\neingegangen"},
        {"id": "I_assign", "type": "user", "lane": "lager", "col": 6, "label": "Paket manuell\nzuordnen", "mark": 2},
        {"id": "I_inspect", "type": "user", "lane": "lager", "col": 7, "label": "Ware prüfen\n(Warteschlange)", "mark": 3, "note": "Ø 4,6 Tage, Dez./Jan. über 7 Tage"},
        {"id": "I_gw", "type": "gateway", "lane": "lager", "col": 8, "label": "Ware in Ordnung?", "label_below": True},
        {"id": "I_excel", "type": "user", "lane": "lager", "col": 9, "label": "Ergebnis in\nExcel eintragen", "mark": 4},
        {"id": "I_partial", "type": "user", "lane": "ks", "col": 9, "label": "Teilgutschrift\nper E-Mail klären"},
        {"id": "I_timer", "type": "timer", "lane": "bh", "col": 10, "label": "Erstattungslauf\n(freitags)", "mark": 5, "cycle": "R/2026-01-02T10:00:00/P7D", "note": "Ø 4,5 Tage Wartezeit"},
        {"id": "I_refund", "type": "user", "lane": "bh", "col": 11, "label": "Erstattung manuell\nim Portal", "mark": 6},
        {"id": "I_end", "type": "end", "lane": "bh", "col": 12, "label": "Erstattung\nerfolgt"},
        {"id": "I_wismr", "type": "annotation", "lane": "kunde", "col": 9, "label": "Keine Statusinfo:\n0,87 Nachfragen\nje Retoure", "mark": 7},
    ],
    "flows": [
        {"from": "I_start", "to": "I_mail"}, {"from": "I_mail", "to": "I_check"}, {"from": "I_check", "to": "I_label"},
        {"from": "I_label", "to": "I_ship"}, {"from": "I_ship", "to": "I_recv"}, {"from": "I_recv", "to": "I_assign"},
        {"from": "I_assign", "to": "I_inspect"}, {"from": "I_inspect", "to": "I_gw"},
        {"from": "I_gw", "to": "I_excel", "label": "ja"}, {"from": "I_gw", "to": "I_partial", "label": "nein", "exit": "vertical"},
        {"from": "I_excel", "to": "I_timer"}, {"from": "I_partial", "to": "I_timer"},
        {"from": "I_timer", "to": "I_refund"}, {"from": "I_refund", "to": "I_end"},
    ],
}

SOLL = {
    "title": "Retourenprozess SOLL", "pool": "Hauswerk Versand GmbH (fiktiv) · SOLL", "mark_kind": "improvement",
    "lanes": [("kunde", "Kunde"), ("portal", "Retourenportal"), ("lager", "Lager"), ("ks", "Kundenservice"), ("pay", "Zahlung (System)")],
    "nodes": [
        {"id": "S_start", "type": "start", "lane": "kunde", "col": 0, "label": "Rückgabe\ngewünscht"},
        {"id": "S_portal", "type": "user", "lane": "kunde", "col": 1, "label": "Im Portal anmelden\n(Grund wählen)", "mark": 1, "new": True},
        {"id": "S_rules", "type": "service", "lane": "portal", "col": 2, "label": "Frist & Anspruch\nautom. prüfen", "mark": 2, "new": True},
        {"id": "S_gw1", "type": "gateway", "lane": "portal", "col": 3, "label": "Berechtigt?", "label_below": True},
        {"id": "S_qr", "type": "service", "lane": "portal", "col": 4, "label": "QR-Code + Status-\nMail senden", "mark": 3, "new": True},
        {"id": "S_reject", "type": "task", "lane": "kunde", "col": 4, "label": "Begründete\nAblehnung erhalten"},
        {"id": "S_rej_end", "type": "end", "lane": "kunde", "col": 5, "label": "Abgelehnt"},
        {"id": "S_drop", "type": "task", "lane": "kunde", "col": 6, "label": "Paket abgeben\n(QR, ohne Drucker)"},
        {"id": "S_scan", "type": "message", "lane": "portal", "col": 7, "label": "Carrier-Scan\nempfangen"},
        {"id": "S_assign", "type": "user", "lane": "lager", "col": 8, "label": "Paket per QR\nscannen, zuordnen", "mark": 4, "new": True},
        {"id": "S_inspect", "type": "user", "lane": "lager", "col": 9, "label": "Prüfung nach\nPrüfregeln A/B/C", "mark": 5, "new": True},
        {"id": "S_gw2", "type": "gateway", "lane": "lager", "col": 10, "label": "Wie erwartet?"},
        {"id": "S_exception", "type": "user", "lane": "ks", "col": 11, "label": "Abweichung klären\n(Ausnahmen)"},
        {"id": "S_refund", "type": "service", "lane": "pay", "col": 12, "label": "Erstattung per\nAPI (täglich)", "mark": 6, "new": True},
        {"id": "S_end", "type": "end", "lane": "pay", "col": 13, "label": "Erstattet, Kunde\ninformiert"},
    ],
    "flows": [
        {"from": "S_start", "to": "S_portal"}, {"from": "S_portal", "to": "S_rules"}, {"from": "S_rules", "to": "S_gw1"},
        {"from": "S_gw1", "to": "S_qr", "label": "ja"}, {"from": "S_gw1", "to": "S_reject", "label": "nein", "exit": "vertical"},
        {"from": "S_reject", "to": "S_rej_end"}, {"from": "S_qr", "to": "S_drop"}, {"from": "S_drop", "to": "S_scan"},
        {"from": "S_scan", "to": "S_assign"}, {"from": "S_assign", "to": "S_inspect"}, {"from": "S_inspect", "to": "S_gw2"},
        {"from": "S_gw2", "to": "S_refund", "label": "ja"}, {"from": "S_gw2", "to": "S_exception", "label": "nein", "exit": "vertical"},
        {"from": "S_exception", "to": "S_refund"}, {"from": "S_refund", "to": "S_end"},
    ],
}

for name, model in [("ist", IST), ("soll", SOLL)]:
    (OUT / f"{name}.svg").write_text(render_svg(model), encoding="utf-8")
    (OUT / f"{name}.bpmn").write_text(render_bpmn(model, name.upper()), encoding="utf-8")
    print("geschrieben:", f"{name}.svg", f"{name}.bpmn")
