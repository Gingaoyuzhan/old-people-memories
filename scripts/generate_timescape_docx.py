from pathlib import Path
import math

from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "deliverables"
ASSET_DIR = OUT_DIR / "_timescape_assets"
DOCX_PATH = OUT_DIR / "TimeScape_创业计划书_图文版.docx"


def ensure_dirs():
    OUT_DIR.mkdir(exist_ok=True)
    ASSET_DIR.mkdir(exist_ok=True)


def load_font(size: int, bold: bool = False):
    candidates = [
        "/System/Library/Fonts/PingFang.ttc",
        "/System/Library/Fonts/Hiragino Sans GB.ttc",
        "/System/Library/Fonts/STHeiti Light.ttc",
        "/System/Library/Fonts/Supplemental/Songti.ttc",
    ]
    for path in candidates:
        font_path = Path(path)
        if not font_path.exists():
            continue
        index = 0 if not bold else 1
        try:
            return ImageFont.truetype(str(font_path), size=size, index=index)
        except Exception:
            try:
                return ImageFont.truetype(str(font_path), size=size)
            except Exception:
                continue
    return ImageFont.load_default()


def wrap_text(text: str, limit: int):
    lines = []
    for raw_line in text.split("\n"):
        current = ""
        for char in raw_line:
            current += char
            if len(current) >= limit:
                lines.append(current)
                current = ""
        if current:
            lines.append(current)
    return "\n".join(lines)


def draw_title(draw, title: str):
    title_font = load_font(34, bold=True)
    draw.text((50, 28), title, fill="#203040", font=title_font)


def draw_box(draw, xy, text, font, fill, outline="#315066", align="center"):
    x1, y1, x2, y2 = xy
    draw.rounded_rectangle(xy, radius=18, fill=fill, outline=outline, width=3)
    width = x2 - x1
    wrapped = wrap_text(text, max(4, int(width / max(font.size, 1) * 2.1)))
    bbox = draw.multiline_textbbox((0, 0), wrapped, font=font, spacing=6, align=align)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    draw.multiline_text(
        ((x1 + x2 - text_w) / 2, (y1 + y2 - text_h) / 2),
        wrapped,
        font=font,
        fill="#1d2a33",
        spacing=6,
        align=align,
    )


def draw_arrow(draw, start, end, color="#506b83", width=5):
    draw.line([start, end], fill=color, width=width)
    angle = math.atan2(end[1] - start[1], end[0] - start[0])
    arrow_len = 16
    arrow_angle = math.pi / 7
    p1 = (
        end[0] - arrow_len * math.cos(angle - arrow_angle),
        end[1] - arrow_len * math.sin(angle - arrow_angle),
    )
    p2 = (
        end[0] - arrow_len * math.cos(angle + arrow_angle),
        end[1] - arrow_len * math.sin(angle + arrow_angle),
    )
    draw.polygon([end, p1, p2], fill=color)


def draw_circle(draw, xy, text, font, fill, outline="#315066"):
    draw.ellipse(xy, fill=fill, outline=outline, width=3)
    bbox = draw.multiline_textbbox((0, 0), text, font=font, spacing=6, align="center")
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    x1, y1, x2, y2 = xy
    draw.multiline_text(
        ((x1 + x2 - text_w) / 2, (y1 + y2 - text_h) / 2),
        text,
        font=font,
        fill="#1d2a33",
        spacing=6,
        align="center",
    )


def create_flow_chart(path: Path, title: str, labels, fill_colors=None, width=1600, height=500):
    img = Image.new("RGB", (width, height), "#f8f6f0")
    draw = ImageDraw.Draw(img)
    draw_title(draw, title)
    font = load_font(28)
    colors = fill_colors or ["#ddeaf8", "#e8f1d8", "#f5e6d6", "#eee1ef", "#e2efee", "#f2efda"]
    box_w = 220
    box_h = 110
    start_x = 50
    gap = (width - 100 - len(labels) * box_w) / max(1, len(labels) - 1)
    y = 210
    boxes = []
    for i, label in enumerate(labels):
        x = start_x + i * (box_w + gap)
        xy = (int(x), y, int(x + box_w), y + box_h)
        boxes.append(xy)
        draw_box(draw, xy, label, font, colors[i % len(colors)])
    for left, right in zip(boxes, boxes[1:]):
        draw_arrow(draw, (left[2], (left[1] + left[3]) // 2), (right[0], (right[1] + right[3]) // 2))
    img.save(path)


def create_hub_chart(path: Path, title: str, center_text: str, nodes):
    img = Image.new("RGB", (1600, 820), "#f8f6f0")
    draw = ImageDraw.Draw(img)
    draw_title(draw, title)
    center_font = load_font(30, bold=True)
    node_font = load_font(28)
    center = (620, 290, 980, 530)
    draw_circle(draw, center, center_text, center_font, "#dfeaf5")
    cx = (center[0] + center[2]) / 2
    cy = (center[1] + center[3]) / 2
    colors = ["#e8f1d8", "#f5e6d6", "#efe0ed", "#ddeeed", "#f2efda", "#e5e2f5"]
    for idx, node in enumerate(nodes):
        xy = node["xy"]
        draw_box(draw, xy, node["text"], node_font, colors[idx % len(colors)])
        tx = (xy[0] + xy[2]) / 2
        ty = (xy[1] + xy[3]) / 2
        draw_arrow(draw, (cx, cy), (tx, ty))
    img.save(path)


def create_project_positioning_chart(path: Path):
    create_flow_chart(
        path,
        "图1  项目定位逻辑图",
        [
            "老龄化加深",
            "家庭记忆流失",
            "记录方式碎片化",
            "长辈数字门槛高",
            "TimeScape 方案介入",
            "形成数字传承闭环",
        ],
    )


def create_target_customer_chart(path: Path):
    create_hub_chart(
        path,
        "图2  目标用户与应用场景图",
        "TimeScape\n核心服务对象",
        [
            {"xy": (80, 110, 420, 250), "text": "普通家庭\n长辈记忆保存\n家庭故事共览"},
            {"xy": (1180, 110, 1520, 250), "text": "社区街道\n口述史采集\n文化档案建设"},
            {"xy": (80, 560, 420, 700), "text": "养老机构\n精神关怀\n活动内容创新"},
            {"xy": (1180, 560, 1520, 700), "text": "学校与文化馆\n校史、红色文化\n地方记忆展示"},
        ],
    )


def create_competition_chart(path: Path):
    img = Image.new("RGB", (1600, 760), "#f8f6f0")
    draw = ImageDraw.Draw(img)
    draw_title(draw, "图3  市场竞争定位图")
    axis_font = load_font(24)
    label_font = load_font(28)
    draw.line((180, 620, 1420, 620), fill="#41596d", width=4)
    draw.line((180, 620, 180, 130), fill="#41596d", width=4)
    draw.text((1380, 635), "内容组织与展示能力", fill="#203040", font=axis_font)
    draw.text((40, 110), "部署与使用成本", fill="#203040", font=axis_font)
    draw.text((150, 635), "低", fill="#203040", font=axis_font)
    draw.text((1410, 635), "高", fill="#203040", font=axis_font)
    draw.text((148, 600), "低", fill="#203040", font=axis_font)
    draw.text((148, 120), "高", fill="#203040", font=axis_font)

    points = [
        ("普通相册/图库", (360, 560), "#7fb3d5"),
        ("聊天/短视频平台", (700, 430), "#90c695"),
        ("专业展陈方案", (1250, 220), "#d9a86c"),
        ("TimeScape", (1180, 500), "#c97fb9"),
    ]
    for label, (x, y), color in points:
        draw.ellipse((x - 18, y - 18, x + 18, y + 18), fill=color, outline="#304759", width=2)
        draw_box(draw, (x - 110, y - 90, x + 170, y - 25), label, label_font, "#ffffff")
    img.save(path)


def create_research_visualization_chart(path: Path):
    img = Image.new("RGB", (1600, 820), "#f8f6f0")
    draw = ImageDraw.Draw(img)
    draw_title(draw, "图4  用户调研结果可视化")
    title_font = load_font(28, bold=True)
    label_font = load_font(24)
    value_font = load_font(22, bold=True)

    left_panel = (60, 120, 770, 740)
    right_panel = (830, 120, 1540, 740)
    draw.rounded_rectangle(left_panel, radius=24, fill="#ffffff", outline="#315066", width=3)
    draw.rounded_rectangle(right_panel, radius=24, fill="#ffffff", outline="#315066", width=3)

    draw.text((95, 155), "用户最看重功能占比（体验性调研 n=8）", fill="#203040", font=title_font)
    draw.text((865, 155), "老年用户最常见痛点排序（提及频次）", fill="#203040", font=title_font)

    features = [
        ("对话式采集", 37.5, "#87b8dc"),
        ("记忆卡片生成", 25.0, "#96c99a"),
        ("图文融合展示", 25.0, "#d9a86c"),
        ("语音播报导览", 12.5, "#c287bd"),
    ]
    base_y = 650
    bar_w = 90
    gap = 55
    start_x = 130
    max_percent = 40
    for idx, (name, value, color) in enumerate(features):
        x1 = start_x + idx * (bar_w + gap)
        x2 = x1 + bar_w
        bar_h = int(340 * value / max_percent)
        y1 = base_y - bar_h
        draw.rounded_rectangle((x1, y1, x2, base_y), radius=14, fill=color, outline="#315066", width=2)
        draw.text((x1 - 6, y1 - 38), f"{value:.1f}%", fill="#203040", font=value_font)
        draw.multiline_text((x1 - 18, 670), wrap_text(name, 4), fill="#203040", font=label_font, spacing=4, align="center")
    draw.line((110, base_y, 690, base_y), fill="#506b83", width=3)

    pains = [
        ("打字与表单输入负担大", 6, "#e78c7f"),
        ("不会整理照片与故事", 5, "#87b8dc"),
        ("历史内容不易回看", 4, "#96c99a"),
        ("担心误删或数据丢失", 3, "#d9a86c"),
    ]
    start_y = 270
    for idx, (name, value, color) in enumerate(pains):
        y = start_y + idx * 110
        draw.text((870, y + 10), f"{idx + 1}. {name}", fill="#203040", font=label_font)
        x1 = 1110
        x2 = x1 + value * 58
        draw.rounded_rectangle((x1, y, x2, y + 42), radius=12, fill=color, outline="#315066", width=2)
        draw.text((x2 + 18, y + 8), f"{value}次", fill="#203040", font=value_font)

    note = "说明：基于项目原型体验性调研整理，主要用于验证需求方向与功能优先级。"
    draw.text((95, 720), note, fill="#5b6a75", font=label_font)
    img.save(path)


def create_market_policy_support_chart(path: Path):
    img = Image.new("RGB", (1600, 860), "#f8f6f0")
    draw = ImageDraw.Draw(img)
    draw_title(draw, "图5  市场与政策支撑图")
    box_font = load_font(26)
    emphasis_font = load_font(30, bold=True)

    cards = [
        (
            (70, 140, 500, 450),
            "#dfeaf5",
            "人口老龄化趋势",
            "国家统计局于2026年2月28日发布的《中华人民共和国2025年国民经济和社会发展统计公报》显示：2025年末60周岁及以上人口32338万人，占全国人口23.0%；65周岁及以上人口22365万人，占15.9%。",
        ),
        (
            (585, 140, 1015, 450),
            "#e8f1d8",
            "银发经济政策支撑",
            "国务院办公厅于2024年1月15日印发《关于发展银发经济增进老年人福祉的意见》，提出4个方面26项举措，明确支持居家助老、社区便民服务、智慧健康养老等方向发展。",
        ),
        (
            (1100, 140, 1530, 450),
            "#f5e6d6",
            "文化数字化战略窗口",
            "中共中央办公厅、国务院办公厅于2022年5月22日印发《关于推进实施国家文化数字化战略的意见》，明确到“十四五”时期末基本建成文化数字化基础设施和服务平台。",
        ),
    ]

    for xy, color, title, body in cards:
        draw_box(draw, xy, f"{title}\n\n{body}", box_font, color)

    target = (520, 590, 1080, 800)
    draw_box(
        draw,
        target,
        "TimeScape 项目窗口期\n\n老龄化需求持续增长 + 银发经济政策支持 + 文化数字化战略推进\n共同为“适老化记忆采集与数字展陈”提供现实应用空间",
        emphasis_font,
        "#efe3f0",
    )
    tcx = (target[0] + target[2]) / 2
    tcy = target[1]
    for xy, *_rest in cards:
        source = ((xy[0] + xy[2]) / 2, xy[3])
        draw_arrow(draw, source, (tcx, tcy))
    img.save(path)


def create_product_architecture_chart(path: Path):
    img = Image.new("RGB", (1600, 820), "#f8f6f0")
    draw = ImageDraw.Draw(img)
    draw_title(draw, "图6  产品功能架构图")
    center_font = load_font(30, bold=True)
    node_font = load_font(27)

    center = (600, 120, 1000, 240)
    draw_box(draw, center, "TimeScape 时光画廊", center_font, "#dbe9f8")

    modules = [
        ((70, 400, 330, 540), "智能访谈模块\n关键词引导提问\n人生阶段回忆"),
        ((380, 400, 640, 540), "结构化记忆模块\n时间地点人物抽取\n记忆卡片生成"),
        ((690, 400, 950, 540), "3D展示模块\n照片墙漫游\n点击聚焦与导览"),
        ((1000, 400, 1260, 540), "语音交互模块\n录音输入\n播报与陪伴"),
        ((1310, 400, 1570, 540), "多端访问模块\n手机、平板、电脑\n浏览器直达"),
    ]
    colors = ["#e8f1d8", "#f5e6d6", "#efe0ed", "#ddeeed", "#f2efda"]
    center_bottom = ((center[0] + center[2]) / 2, center[3])
    for idx, (xy, text) in enumerate(modules):
        draw_box(draw, xy, text, node_font, colors[idx])
        target = ((xy[0] + xy[2]) / 2, xy[1])
        draw_arrow(draw, center_bottom, target)
    img.save(path)


def create_technical_route_chart(path: Path):
    create_flow_chart(
        path,
        "图7  技术实现路线图",
        [
            "语音/图片输入",
            "AI 访谈引导",
            "信息抽取与清洗",
            "JSON 轻量存储",
            "记忆卡片生成",
            "3D 画廊与语音导览",
        ],
    )


def create_user_journey_chart(path: Path):
    create_flow_chart(
        path,
        "图8  典型用户使用流程图",
        [
            "进入访谈页面",
            "语音讲述故事",
            "生成记忆卡片",
            "上传照片补充",
            "进入时光画廊",
            "家人共同浏览",
        ],
    )


def create_business_model_chart(path: Path):
    create_hub_chart(
        path,
        "图9  商业模式示意图",
        "TimeScape\n商业模式",
        [
            {"xy": (80, 120, 430, 250), "text": "价值主张\n低门槛采集\n沉浸式展示\n文化长期保存"},
            {"xy": (1170, 120, 1520, 250), "text": "客户细分\n家庭、社区、养老机构\n学校、纪念馆、文化馆"},
            {"xy": (80, 565, 430, 695), "text": "收入来源\n机构部署\n定制开发\n维护培训与模板服务"},
            {"xy": (1170, 565, 1520, 695), "text": "成本结构\n研发、测试、推广\n演示物料与运维"},
            {"xy": (620, 650, 980, 770), "text": "拓展路径\n家庭示范\n社区试点\n组织复制"},
        ],
    )


def create_strategy_roadmap_chart(path: Path):
    img = Image.new("RGB", (1600, 720), "#f8f6f0")
    draw = ImageDraw.Draw(img)
    draw_title(draw, "图10  三阶段发展路线图")
    font = load_font(27)
    phase_font = load_font(30, bold=True)
    draw.line((130, 510, 1470, 510), fill="#4b6479", width=6)
    positions = [
        ((160, 250, 500, 430), "第一阶段\n产品研发与验证\n完善采集、卡片和3D核心能力"),
        ((630, 180, 970, 360), "第二阶段\n试点落地与场景打磨\n进入社区、家庭和养老机构"),
        ((1100, 250, 1440, 430), "第三阶段\n复制推广与合作拓展\n形成标准化解决方案"),
    ]
    colors = ["#ddeaf8", "#e8f1d8", "#f5e6d6"]
    points = [330, 800, 1270]
    for idx, ((x1, y1, x2, y2), text) in enumerate(positions):
        draw_box(draw, (x1, y1, x2, y2), text, font, colors[idx])
        draw.ellipse((points[idx] - 16, 494, points[idx] + 16, 526), fill="#48627c", outline="#48627c")
    draw.text((250, 550), "2026 上半年", fill="#203040", font=phase_font)
    draw.text((710, 550), "2026 下半年", fill="#203040", font=phase_font)
    draw.text((1170, 550), "2027 及以后", fill="#203040", font=phase_font)
    img.save(path)


def create_marketing_network_chart(path: Path):
    create_hub_chart(
        path,
        "图11  营销传播与合作网络图",
        "品牌传播\n与用户增长",
        [
            {"xy": (90, 120, 410, 250), "text": "社区试点\n真实案例沉淀\n口碑式扩散"},
            {"xy": (1190, 120, 1510, 250), "text": "校园赛事\n项目展示\n专家评审背书"},
            {"xy": (90, 565, 410, 695), "text": "媒体与短视频\n故事化传播\n产品演示扩散"},
            {"xy": (1190, 565, 1510, 695), "text": "合作机构\n养老机构、学校\n文化馆联动"},
            {"xy": (640, 650, 960, 770), "text": "用户活动\n家风故事征集\n家庭记忆展映"},
        ],
    )


def create_finance_chart(path: Path):
    img = Image.new("RGB", (1600, 760), "#f8f6f0")
    draw = ImageDraw.Draw(img)
    draw_title(draw, "图12  财务收入增长示意图")
    font = load_font(24)
    big_font = load_font(28, bold=True)
    draw.line((180, 620, 1420, 620), fill="#40586c", width=4)
    draw.line((180, 620, 180, 150), fill="#40586c", width=4)
    years = ["第1年", "第2年", "第3年"]
    revenue = [1, 4, 8]
    profit = [-2.3, 0.5, 4.5]
    x_positions = [420, 760, 1100]
    max_value = 8
    for year, rev, prof, x in zip(years, revenue, profit, x_positions):
        bar_h = int(360 * rev / max_value)
        draw.rounded_rectangle((x, 620 - bar_h, x + 120, 620), radius=10, fill="#87b8dc", outline="#315066", width=2)
        draw.text((x + 20, 630), year, fill="#203040", font=big_font)
        draw.text((x + 8, 620 - bar_h - 38), f"收入 {rev} 万", fill="#203040", font=font)
        profit_y = 620 - int(360 * max(prof, 0) / max_value)
        point_color = "#c57fb3" if prof >= 0 else "#c96a5b"
        draw.ellipse((x + 45, profit_y - 12, x + 69, profit_y + 12), fill=point_color, outline="#315066", width=2)
        draw.text((x - 10, profit_y - 42), f"净收益 {prof} 万", fill="#203040", font=font)
    draw.line(
        [(x + 57, 620 - int(360 * max(p, 0) / max_value)) for x, p in zip(x_positions, profit)],
        fill="#c57fb3",
        width=4,
    )
    img.save(path)


def create_risk_chart(path: Path):
    create_hub_chart(
        path,
        "图13  风险控制闭环图",
        "风险治理\n闭环机制",
        [
            {"xy": (90, 120, 410, 250), "text": "技术风险\n多端测试\n性能优化\n灰度验证"},
            {"xy": (1190, 120, 1510, 250), "text": "数据风险\n本地持久化\n备份恢复\n权限约束"},
            {"xy": (90, 565, 410, 695), "text": "用户风险\n适老化界面\n语音优先\n低学习成本"},
            {"xy": (1190, 565, 1510, 695), "text": "推广风险\n先试点后复制\n以案例带动合作"},
        ],
    )


def create_innovation_chart(path: Path):
    create_flow_chart(
        path,
        "图14  创新价值闭环图",
        [
            "口述采集",
            "智能提炼",
            "长期存储",
            "沉浸展示",
            "家庭共情",
            "社会传播",
        ],
    )


def set_rfonts(element, font_name: str):
    rpr = element.get_or_add_rPr()
    rfonts = rpr.rFonts
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    rfonts.set(qn("w:eastAsia"), font_name)
    rfonts.set(qn("w:ascii"), font_name)
    rfonts.set(qn("w:hAnsi"), font_name)


def set_run_font(run, name="宋体", size=12, bold=False):
    run.font.name = name
    run.font.size = Pt(size)
    run.bold = bold
    set_rfonts(run._element, name)


def set_style_font(style, name="宋体", size=12, bold=False):
    style.font.name = name
    style.font.size = Pt(size)
    style.font.bold = bold
    set_rfonts(style._element, name)


def set_doc_defaults(doc: Document):
    set_style_font(doc.styles["Normal"], "宋体", 12)
    set_style_font(doc.styles["Heading 1"], "黑体", 15, True)
    set_style_font(doc.styles["Heading 2"], "黑体", 13, True)
    set_style_font(doc.styles["Title"], "黑体", 22, True)
    for section in doc.sections:
        section.top_margin = Cm(2.54)
        section.bottom_margin = Cm(2.54)
        section.left_margin = Cm(3.0)
        section.right_margin = Cm(2.5)


def enable_update_fields(doc: Document):
    update_fields = OxmlElement("w:updateFields")
    update_fields.set(qn("w:val"), "true")
    doc.settings.element.append(update_fields)


def add_cover(doc: Document):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(80)
    run = p.add_run("创业计划书")
    set_run_font(run, "黑体", 22, True)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(18)
    run = p.add_run("TimeScape 时光画廊")
    set_run_font(run, "黑体", 20, True)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(12)
    run = p.add_run("面向老年口述记忆采集与沉浸式展示的数字平台")
    set_run_font(run, "宋体", 14)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(120)

    for line in [
        "项目类型：银发科技与数字人文融合创新项目",
        "文稿版本：比赛提交图文版",
        "输出形式：Word 正式版（含目录与图示）",
    ]:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(line)
        set_run_font(run, "宋体", 13)


def add_toc_page(doc: Document):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("目录")
    set_run_font(run, "黑体", 18, True)

    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.line_spacing = 1.5
    run = paragraph.add_run()
    fld_char_begin = OxmlElement("w:fldChar")
    fld_char_begin.set(qn("w:fldCharType"), "begin")
    instr_text = OxmlElement("w:instrText")
    instr_text.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    instr_text.text = 'TOC \\o "1-2" \\h \\z \\u'
    fld_char_separate = OxmlElement("w:fldChar")
    fld_char_separate.set(qn("w:fldCharType"), "separate")
    run._r.append(fld_char_begin)
    run._r.append(instr_text)
    run._r.append(fld_char_separate)
    notice = paragraph.add_run("目录将在 Word 打开后自动更新；如未刷新，可右键目录选择“更新域”。")
    set_run_font(notice, "宋体", 12)
    end_run = paragraph.add_run()
    fld_char_end = OxmlElement("w:fldChar")
    fld_char_end.set(qn("w:fldCharType"), "end")
    end_run._r.append(fld_char_end)


def add_heading(doc: Document, text: str, level: int = 1):
    paragraph = doc.add_paragraph(style=f"Heading {level}")
    paragraph.paragraph_format.space_before = Pt(12 if level == 1 else 6)
    paragraph.paragraph_format.space_after = Pt(6)
    paragraph.paragraph_format.line_spacing = 1.25
    run = paragraph.add_run(text)
    set_run_font(run, "黑体", 15 if level == 1 else 13, True)


def add_paragraph(doc: Document, text: str):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.first_line_indent = Cm(0.74)
    paragraph.paragraph_format.line_spacing = 1.5
    paragraph.paragraph_format.space_after = Pt(3)
    run = paragraph.add_run(text.strip())
    set_run_font(run, "宋体", 12)


def add_caption(doc: Document, text: str):
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run(text)
    set_run_font(run, "宋体", 10)


def add_picture(doc: Document, path: Path, caption: str, width_cm: float = 15.6):
    doc.add_picture(str(path), width=Cm(width_cm))
    add_caption(doc, caption)


def add_picture_if_exists(doc: Document, path: Path, caption: str, width_cm: float = 15.6):
    if path.exists():
        add_picture(doc, path, caption, width_cm)


def add_table(doc: Document, headers, rows):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    for idx, header in enumerate(headers):
        p = table.rows[0].cells[idx].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(header)
        set_run_font(run, "黑体", 11, True)
    for row in rows:
        cells = table.add_row().cells
        for idx, value in enumerate(row):
            p = cells[idx].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run = p.add_run(str(value))
            set_run_font(run, "宋体", 10)
    doc.add_paragraph()


def text_length(doc: Document):
    parts = [p.text for p in doc.paragraphs]
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                parts.append(cell.text)
    merged = "".join(parts)
    return len("".join(ch for ch in merged if not ch.isspace()))


def build_document():
    ensure_dirs()

    charts = {
        "positioning": ASSET_DIR / "chart_project_positioning.png",
        "customers": ASSET_DIR / "chart_target_customers.png",
        "competition": ASSET_DIR / "chart_competition.png",
        "research": ASSET_DIR / "chart_research_visualization.png",
        "policy": ASSET_DIR / "chart_market_policy_support.png",
        "product": ASSET_DIR / "chart_product_architecture.png",
        "technical": ASSET_DIR / "chart_technical_route.png",
        "journey": ASSET_DIR / "chart_user_journey.png",
        "business": ASSET_DIR / "chart_business_model.png",
        "roadmap": ASSET_DIR / "chart_strategy_roadmap.png",
        "marketing": ASSET_DIR / "chart_marketing_network.png",
        "finance": ASSET_DIR / "chart_finance.png",
        "risk": ASSET_DIR / "chart_risk_control.png",
        "innovation": ASSET_DIR / "chart_innovation_cycle.png",
    }
    screenshots = {
        "home": OUT_DIR / "screenshots" / "home.png",
        "interview": OUT_DIR / "screenshots" / "interview.png",
        "history": OUT_DIR / "screenshots" / "history.png",
        "history_detail": OUT_DIR / "screenshots" / "history-detail.png",
        "gallery": OUT_DIR / "screenshots" / "gallery.png",
    }

    create_project_positioning_chart(charts["positioning"])
    create_target_customer_chart(charts["customers"])
    create_competition_chart(charts["competition"])
    create_research_visualization_chart(charts["research"])
    create_market_policy_support_chart(charts["policy"])
    create_product_architecture_chart(charts["product"])
    create_technical_route_chart(charts["technical"])
    create_user_journey_chart(charts["journey"])
    create_business_model_chart(charts["business"])
    create_strategy_roadmap_chart(charts["roadmap"])
    create_marketing_network_chart(charts["marketing"])
    create_finance_chart(charts["finance"])
    create_risk_chart(charts["risk"])
    create_innovation_chart(charts["innovation"])

    doc = Document()
    set_doc_defaults(doc)
    enable_update_fields(doc)

    add_cover(doc)
    doc.add_page_break()
    add_toc_page(doc)
    doc.add_page_break()

    add_heading(doc, "一、项目摘要", 1)
    add_heading(doc, "1.1 项目背景与问题提出", 2)
    add_paragraph(
        doc,
        "随着我国人口老龄化程度不断加深，家庭代际交流方式正在发生明显变化。许多老年人的人生经历、奋斗故事、家庭记忆、时代见闻以及包含家风家训在内的情感资产，仍然停留在口头叙述层面，尚未形成可沉淀、可回顾、可传播的数字内容。一旦家庭没有及时记录，记忆往往会随着时间推移而碎片化、模糊化，最终造成不可逆的文化流失。",
    )
    add_paragraph(
        doc,
        "当前常见的记录方式主要包括纸质相册、手机图库、聊天记录和零散短视频，但这些工具大多只能保存单一类型的信息，难以把照片、语音、文字、时间线和人物关系有机组织起来。更重要的是，传统数字产品普遍面向年轻用户设计，操作流程偏复杂，老年人在输入、编辑、查找和管理内容时往往会感到不适应，这也是家庭记忆数字化迟迟难以推进的核心原因之一。",
    )
    add_heading(doc, "1.2 项目方案概述", 2)
    add_paragraph(
        doc,
        "TimeScape 时光画廊聚焦“记忆采集、智能整理、沉浸展示、长期传承”四个关键环节，提出一套面向家庭与社区场景的轻量化数字解决方案。系统以自然对话作为主要交互入口，通过引导式访谈让长辈像聊天一样讲述自己的童年、求学、工作、家庭和时代经历，再自动抽取时间、地点、人物、事件和情感线索，生成可归档、可浏览的结构化记忆卡片。",
    )
    add_paragraph(
        doc,
        "在展示层面，平台将静态的照片与文本升级为可漫游、可聚焦、可导览的三维时光画廊，让家庭成员能够在沉浸式空间中重新观看照片、聆听故事、理解记忆背后的情感关联。项目采用 Web 全栈架构和轻量存储方案，兼顾展示效果与部署成本，不依赖高昂硬件和复杂数据库维护，适合快速演示、校园孵化和基层场景推广。",
    )
    add_heading(doc, "1.3 项目价值与发展意义", 2)
    add_paragraph(
        doc,
        "从社会价值看，TimeScape 并不仅仅是一个技术工具，更是一种数字时代的文化传承方式。它能够帮助家庭把长辈的人生故事转化为可保存的数字资产，缓解代际沟通断层，增强家庭成员之间的理解与情感联结；同时也可以延伸到社区口述史、乡村文化记忆、红色教育、校史建设等公共文化场景，为基层文化数字化提供一套可操作、可复制、可传播的解决方案。",
    )
    add_paragraph(
        doc,
        "从商业价值看，项目具有低成本进入、场景多元、服务延展性强的特点。其核心优势不是单点功能，而是完整的“采集—提炼—存储—展示—传承”闭环能力。随着智慧养老、数字人文、社区文化服务等领域的持续发展，该项目具备良好的试点价值、赛事展示价值与后续市场拓展潜力。",
    )
    add_picture(doc, charts["positioning"], "图1 项目定位逻辑图")

    add_heading(doc, "二、市场分析", 1)
    add_heading(doc, "2.1 行业背景与市场环境", 2)
    add_paragraph(
        doc,
        "老龄化社会的到来使“如何保存人生故事、如何延续家庭文化、如何提升精神陪伴质量”成为越来越现实的问题。过去，家庭记忆主要依赖口口相传和纸质照片保存；如今，虽然移动互联网让影像记录更加方便，但碎片化的信息分布反而加剧了记忆管理难度。大量老人的人生经验被封存在零散的手机相册、聊天记录和短视频中，缺少结构化整理，后代即便拥有资料，也很难理解其背后的故事脉络与时代背景。",
    )
    add_paragraph(
        doc,
        "与此同时，社区治理、乡村振兴、红色教育和校园文化建设等公共文化领域，也在持续推动本地史料数字化与口述档案建设。这些场景普遍存在相似需求：一是采集对象年龄层较高，输入方式必须足够简单；二是内容类型复杂，需要多模态融合；三是展示结果既要有档案价值，也要具备传播和教育价值。TimeScape 正是在这一行业背景下切入，既面向家庭情感需求，也面向组织级文化服务需求。",
    )
    add_heading(doc, "2.2 市场痛点与需求识别", 2)
    add_paragraph(
        doc,
        "从用户端看，家庭记忆管理的痛点主要体现在四个方面。第一，内容碎片化严重，照片、语音、文字、人物信息彼此割裂，难以形成完整叙事；第二，老年用户数字操作负担较大，愿意讲但不愿意填、不会填，导致记录工作通常由年轻人代劳，难以持续；第三，传统展示方式感染力不足，静态相册无法充分承载人生故事的情境与情感；第四，家人之间缺少共同浏览和回忆的载体，记忆留存常常变成“存了很多，但很少再看”。",
    )
    add_paragraph(
        doc,
        "从机构端看，社区、学校、养老机构等单位在文化档案建设方面常常受限于预算、技术和维护能力。高成本的专业展陈方案虽然效果好，但部署复杂，不适合小规模或长期日常使用；而普通文档和表格方案又过于枯燥，难以形成传播效果。由此可见，市场真正需要的是一种兼顾低成本、低门槛、可沉淀、可展示和可复制的中间型解决方案。",
    )
    add_table(
        doc,
        ["市场痛点", "具体表现", "TimeScape 对应方案"],
        [
            ["记录碎片化", "照片、语音、文字分散在不同平台，难以形成完整人生叙事", "统一整合为可检索、可浏览的记忆档案"],
            ["数字门槛高", "长辈不会打字、不熟悉复杂界面，记录意愿难以转化为实际行动", "采用自然对话与语音交互，降低使用门槛"],
            ["展示形式弱", "传统相册与文档缺少故事性和沉浸感，年轻家庭成员参与度低", "建设 3D 时光画廊与导览式浏览体验"],
            ["机构工具不足", "基层文化单位难以承担昂贵展陈成本，也缺乏长期维护能力", "提供轻量部署、低成本、可复制的数字化方案"],
        ],
    )
    add_heading(doc, "2.3 目标客户与应用场景", 2)
    add_paragraph(
        doc,
        "项目的第一类目标客户是普通家庭。对这部分用户而言，产品最直接的价值在于帮助他们为长辈留住人生故事、为子女后代留住家庭记忆。它既可以用于单次集中采集，例如节假日陪伴式访谈，也可以作为持续记录工具，让家庭成员在长期互动中逐渐补全一份完整的数字记忆档案。",
    )
    add_paragraph(
        doc,
        "第二类目标客户是社区、街道、养老机构及教育文化单位。社区可用它进行居民口述史整理，养老机构可将其作为精神文化活动和回忆疗愈辅助工具，学校与文化馆则可将其用于校史、地方史、红色故事和主题教育展示。项目具有明显的跨场景迁移能力，一个核心平台即可衍生出多种场景化版本，这是其后续推广的重要基础。",
    )
    add_picture(doc, charts["customers"], "图2 目标用户与应用场景图")
    add_heading(doc, "2.4 竞争格局与差异化优势", 2)
    add_paragraph(
        doc,
        "与普通相册和图库产品相比，TimeScape 的差异化不在于“存得更多”，而在于“整理得更像人生叙事”。普通相册适合保存影像，却难以表达照片背后的时间、地点与事件关系；聊天和短视频平台强调传播效率，却不适合做长期归档；专业展陈方案虽具沉浸感，但部署门槛和使用成本较高。TimeScape 处在这几类产品之间，兼顾低成本、可视化和结构化三种优势。",
    )
    add_paragraph(
        doc,
        "因此，本项目的竞争策略不是与大型平台直接对抗，而是在“适老化记忆数字化”和“轻量文化展陈”两个细分领域建立优势。其核心竞争力包括：以对话式采集替代复杂录入，以记忆卡片提高内容组织效率，以 3D 空间提升展示体验，以轻量化架构降低部署成本。这四点结合后，构成了较强的产品辨识度和应用价值。",
    )
    add_picture(doc, charts["competition"], "图3 市场竞争定位图")
    add_heading(doc, "2.5 用户调研与需求验证", 2)
    add_paragraph(
        doc,
        "在项目原型测试阶段，项目组采用体验性调研方式，围绕目标用户开展了小样本需求验证。调研对象共 8 人，其中 60 岁及以上老年体验者 4 人、家庭子女或照护者 2 人、社区与养老服务相关人员 2 人。调研形式以半结构化访谈和任务体验观察为主，重点围绕“是否愿意讲述、是否容易操作、是否愿意再次浏览、是否适合机构场景”四个维度展开。",
    )
    add_paragraph(
        doc,
        "调研结果表明，老年体验者普遍更愿意通过“像聊天一样”的方式讲述往事，而不是面对较长的文字表单进行输入；在 4 位老年体验者中，有 3 位明确表示语音和引导式提问能显著降低表达压力。家庭成员则更关注内容能否被系统整理和长期保存，他们普遍认为“照片与故事绑定展示”比单纯存图更有意义，尤其适合节假日家庭共同回看。社区与养老服务相关人员则更看重成果展示能力，认为如果系统能持续沉淀口述内容并生成可展示成果，将适合用于居民口述史采集、长者精神关怀活动和主题文化展示。",
    )
    add_paragraph(
        doc,
        "在体验反馈中，用户最认可的三项能力分别是：第一，对话式采集降低了使用门槛；第二，结构化记忆卡片有助于把故事从“说过”变成“留住”；第三，3D 画廊和精选展示增强了成果的可看性与分享价值。同时，调研也暴露出后续优化方向，包括需要进一步简化首次进入时的操作提示、增强历史内容的编辑说明，以及在移动端继续优化页面信息密度。总体来看，小样本调研验证了项目的核心价值方向，也为后续迭代提供了明确依据。",
    )
    add_picture(doc, charts["research"], "图4 用户调研结果可视化")
    add_heading(doc, "2.6 市场数据与政策支撑", 2)
    add_paragraph(
        doc,
        "项目所面向的市场并非抽象概念，而是有明确人口趋势和政策背景支撑。根据国家统计局于2026年2月28日发布的《中华人民共和国2025年国民经济和社会发展统计公报》，2025年末全国60周岁及以上人口为32338万人，占全国人口的23.0%；其中65周岁及以上人口为22365万人，占15.9%。这意味着老龄服务、代际沟通、精神陪伴和记忆留存不再只是个别家庭问题，而是与越来越大规模的人群需求直接相关。",
    )
    add_paragraph(
        doc,
        "在政策层面，国务院办公厅于2024年1月15日印发《关于发展银发经济增进老年人福祉的意见》，明确提出4个方面26项举措，强调围绕老年群体需求培育高品质服务模式，推动居家助老、社区便民、智慧健康养老等方向发展。TimeScape 所聚焦的“适老化数字交互、家庭记忆服务、社区文化记录”与这一政策导向具有较强契合性，为项目后续进入社区、养老机构和基层服务场景提供了现实依据。",
    )
    add_paragraph(
        doc,
        "此外，中共中央办公厅、国务院办公厅于2022年5月22日印发《关于推进实施国家文化数字化战略的意见》，明确提出到“十四五”时期末基本建成文化数字化基础设施和服务平台。该战略说明文化资源数字化、传播化、场景化呈现已成为国家层面的长期方向。TimeScape 将老年口述记忆、家庭影像和地方故事转化为可管理、可展示、可传播的数字内容，正处在银发服务与文化数字化双重政策窗口期之中。",
    )
    add_picture(doc, charts["policy"], "图5 市场与政策支撑图")

    add_heading(doc, "三、产品或服务", 1)
    add_heading(doc, "3.1 产品定位与设计原则", 2)
    add_paragraph(
        doc,
        "TimeScape 时光画廊是一款面向老年人口述记忆采集、家庭情感传承和公共文化记录的 Web 平台。产品设计遵循四项基本原则：第一，适老化原则，界面简洁、文字清晰、操作路径短，优先支持语音交互；第二，结构化原则，系统自动把非结构化叙述转换为可管理的记忆单元；第三，沉浸化原则，用空间化展示方式提升内容感染力；第四，轻量化原则，尽量降低部署、维护和演示成本。",
    )
    add_paragraph(
        doc,
        "在功能定位上，TimeScape 不是单纯记录工具，也不是单纯展示工具，而是一套从采集到传播的一体化平台。它既要解决“怎么让长辈愿意讲、方便讲”的问题，也要解决“怎么让家人看得进去、记得下来”的问题，还要进一步满足社区和机构对档案沉淀、成果展示和长期复用的需求。",
    )
    add_heading(doc, "3.2 核心功能体系", 2)
    add_paragraph(
        doc,
        "智能访谈模块是系统的入口。平台通过主题化问题和关键词追问，引导用户从童年、求学、工作、婚姻、家庭、时代变化等多个维度展开回忆。相比一次性表单填写，访谈式交互更符合老年用户的表达习惯，也更容易激发细节回忆和情感叙述，从而提升采集内容的丰富度和真实性。",
    )
    add_paragraph(
        doc,
        "结构化记忆模块承担内容整理任务。系统可在访谈完成后自动抽取时间、地点、人物、事件、情感关键词等信息，并将其组织为标准化记忆卡片。卡片不仅能提高内容可读性，也为后续的时间线排序、照片匹配、搜索检索和精选导览提供了数据基础，使口述材料从“原始故事”转变为“可管理资产”。",
    )
    add_paragraph(
        doc,
        "3D 展示模块和语音交互模块共同构成产品亮点。前者将记忆卡片、家庭照片和精选内容布置在数字画廊中，支持漫游浏览、点击聚焦和自动导览；后者支持录音输入、语音转文字和文字转语音播报，使采集与浏览过程更自然、更具陪伴感。多端访问模块进一步保证了用户可通过手机、平板和电脑浏览器直接使用系统，无需额外安装客户端。",
    )
    add_picture(doc, charts["product"], "图6 产品功能架构图")
    add_heading(doc, "3.3 技术架构与实现路线", 2)
    add_paragraph(
        doc,
        "项目采用 B/S 架构，前端基于 Next.js 与 React 搭建交互界面，利用组件化方式实现访谈页面、历史记录页面、画廊页面和特色展示页面。Three.js 负责 3D 场景渲染与空间交互，使用户可以在浏览器环境下完成相对完整的沉浸式体验。后端通过 API 接口负责会话管理、媒体访问、记忆卡片移动、数据读取与写入等功能，整体结构清晰、便于迭代。",
    )
    add_paragraph(
        doc,
        "在数据层面，系统当前采用 JSON 轻量存储方案，不依赖传统数据库即可完成基础持久化，便于项目在比赛、课堂展示、家庭试用及基层单位部署时快速落地。这一路线虽然更偏轻量，但并不排斥后续扩展，未来可根据使用规模进一步升级为数据库化存储、权限管理和多用户协同结构，从而完成从原型到产品化的自然过渡。",
    )
    add_picture(doc, charts["technical"], "图7 技术实现路线图")
    add_heading(doc, "3.4 用户体验流程与应用逻辑", 2)
    add_paragraph(
        doc,
        "从用户体验角度看，TimeScape 的使用路径被设计成一种低认知负担的连续流程。用户进入访谈页面后，系统通过清晰提示引导其开始讲述；访谈结束后，系统会自动生成记忆卡片并允许用户补充照片或调整内容顺序；随后，家庭成员可直接进入时光画廊进行浏览，在空间化场景中查看照片、阅读故事并收听语音介绍。整个过程从“讲”到“看”形成自然闭环，减少工具感，增强情感体验。",
    )
    add_paragraph(
        doc,
        "这一流程同时兼顾了内容生产与内容消费两种需求。对讲述者而言，它降低了输入门槛；对浏览者而言，它增强了观看动力和参与感；对组织用户而言，它则提供了可以持续采集、随时更新和集中展示的工作流基础。这意味着该产品并非只能停留在一次性演示，而具备一定的长期使用潜力。",
    )
    add_picture(doc, charts["journey"], "图8 典型用户使用流程图")

    add_heading(doc, "四、商业模式", 1)
    add_heading(doc, "4.1 客户细分与价值主张", 2)
    add_paragraph(
        doc,
        "项目面向的客户可以分为家庭用户与组织用户两大类。家庭用户更看重情感价值、纪念意义和操作友好性，希望用一种不打扰长辈、不增加学习压力的方式，把家庭故事慢慢记录下来；组织用户则更看重内容整理效率、成果展示效果和方案的可复制性，希望在有限预算下完成口述史、文化档案或精神关怀活动的数字化建设。",
    )
    add_paragraph(
        doc,
        "因此，TimeScape 的价值主张可以概括为三点：第一，让非结构化口述内容变成可长期积累的数字记忆资产；第二，让静态照片和文字资料升级为更具沉浸感和教育性的展示成果；第三，以较低的部署与维护成本，为家庭和基层机构提供能够长期使用的数字传承工具。这种价值主张兼顾情感温度与工具效率，是项目能够进入不同场景的根本原因。",
    )
    add_heading(doc, "4.2 收入来源与成本结构", 2)
    add_paragraph(
        doc,
        "在收入模式上，项目可采取“基础平台+场景化服务”的组合方式。前期可通过社区试点、课程项目、养老机构合作和校园展示等方式获取典型案例，并以小规模部署、定制界面、展陈设计和技术支持形成收入；中后期则可以进一步拓展模板服务、导览内容设计、系统培训与运维支持等增值服务，逐步形成较稳定的复合收入结构。",
    )
    add_paragraph(
        doc,
        "在成本结构上，项目最大的优势是轻资产。由于采用浏览器访问、前后端一体化开发和 JSON 轻量存储，前期不需要高昂服务器和复杂数据库运维费用。主要成本集中在研发时间、人力投入、测试优化、试点推进和展示传播物料等方面。这种成本结构适合创新创业项目早期验证，也便于在比赛中突出“投入可控、复制效率高”的特点。",
    )
    add_picture(doc, charts["business"], "图9 商业模式示意图")
    add_heading(doc, "4.3 业务拓展路径", 2)
    add_paragraph(
        doc,
        "项目的业务拓展路径可以分为“从家庭到社区、从单点到场景、从展示到服务”三个层次。第一步先在家庭和校园环境中验证产品可用性与展示吸引力，形成直观案例；第二步进入社区、养老机构、学校和文化馆等组织场景，将工具转化为服务方案；第三步在成熟场景中输出标准化模板和合作模式，提高复制效率与品牌影响力。",
    )
    add_paragraph(
        doc,
        "这种路径的优势在于风险较低。项目不需要一开始就承受大规模商业化压力，而是可以通过样板案例不断打磨产品、积累反馈、修正细节，再逐步扩大外部合作范围。对于创业类比赛而言，这种“先验证再放大”的策略也更具可信度和可执行性。",
    )

    add_heading(doc, "五、创业团队", 1)
    add_heading(doc, "5.1 实名团队成员介绍", 2)
    add_paragraph(
        doc,
        "高榆展，队长，廊坊师范学院电子信息工程学院计算机科学与技术专业，负责项目总体方案设计、核心前端实现、系统联调、文稿整合与答辩展示，是本项目的主要统筹者和技术牵引者。",
    )
    add_paragraph(
        doc,
        "李晓晨，队员，廊坊师范学院电子信息工程学院计算机科学与技术专业，主要负责用户调研、交互流程梳理、访谈内容组织与测试反馈整理，重点参与适老化使用体验优化。",
    )
    add_paragraph(
        doc,
        "郭子正，队员，廊坊师范学院电子信息工程学院计算机科学与技术专业，主要负责后端接口逻辑、数据组织与运行流程梳理，参与系统稳定性支持和功能联调工作。",
    )
    add_paragraph(
        doc,
        "李祖祎，队员，廊坊师范学院电子信息工程学院计算机科学与技术专业，主要负责 3D 展示模块、视觉素材整理与时光画廊内容呈现优化，参与沉浸式展示效果打磨。",
    )
    add_paragraph(
        doc,
        "李江浩，队员，廊坊师范学院电子信息工程学院计算机科学与技术专业，主要负责功能测试、多端运行验证、问题排查与技术支持，保障系统演示流程完整可用。",
    )
    add_paragraph(
        doc,
        "李佳茹，队员，廊坊师范学院电子信息工程学院计算机科学与技术专业，主要负责市场分析、运营策划、商业模式梳理与文案整理，参与项目推广思路和参赛材料完善。",
    )
    add_heading(doc, "5.2 指导老师与专业支持", 2)
    add_paragraph(
        doc,
        "王顺晔，指导老师，廊坊师范学院电子信息工程学院计算机科学与技术相关专业教师，为项目提供方向把控、技术路线论证、创新点提炼和比赛展示指导。指导过程中，老师重点帮助团队从技术实现、适老化场景价值和创业表达逻辑三个维度提升项目成熟度，使作品兼顾工程实现与参赛表达。",
    )
    add_heading(doc, "5.3 团队优势与协同机制", 2)
    add_paragraph(
        doc,
        "团队优势主要体现在三个方面。首先，成员均来自同一学科背景，具备较强的协同开发与沟通基础，能够围绕统一目标快速推进。其次，团队将产品策划、前端交互、后端服务、3D 展示、测试验证和运营表达相结合，形成从需求洞察到系统实现再到文稿输出的完整链条。再次，团队能够把“适老化交互”和“沉浸式数字展陈”两个方向结合起来，使项目在技术上可实现、在场景上可理解、在比赛中可展示。",
    )
    add_paragraph(
        doc,
        "在协同机制上，项目采用“需求讨论—模块实现—集中联调—场景复盘”的迭代方式推进。队长负责整体节奏与关键决策，其他成员按模块分工并在重要节点进行集中评审，确保页面表现、功能逻辑和文稿表达保持一致。这种协作模式有助于在有限时间内兼顾产品完成度、展示效果与参赛材料质量。",
    )

    add_heading(doc, "六、战略与经营计划", 1)
    add_heading(doc, "6.1 使命、愿景与发展方向", 2)
    add_paragraph(
        doc,
        "TimeScape 的使命是利用数字技术帮助更多家庭留住人生故事、帮助更多组织保存地方文化记忆，让原本容易流失的情感和历史经验转化为可以被看见、被听见、被传承的数字资产。其愿景是成为面向家庭、社区和基层文化机构的轻量化数字记忆平台，在银发科技与数字人文交叉领域形成具有代表性的解决方案。",
    )
    add_paragraph(
        doc,
        "项目的发展方向不局限于单一产品功能，而是逐步构建从采集到展陈的完整能力，并在不同场景中形成可复制的模板。未来可以根据用户规模与合作深度，逐步扩展到智能搜索、多人协作编辑、云端同步、纪念册生成、主题展陈模板等能力，使平台从演示原型向更成熟的产品形态过渡。",
    )
    add_heading(doc, "6.2 分阶段推进策略", 2)
    add_paragraph(
        doc,
        "第一阶段是产品研发与验证阶段，重点是把访谈采集、结构化卡片和 3D 画廊三项核心能力做稳定，保证系统能够顺畅运行、逻辑清晰、演示完整。在这一阶段，项目的关键任务不是追求功能过多，而是确保产品最核心的价值链条完整可感知，让用户能够明显体验到“从故事到画廊”的转变。",
    )
    add_paragraph(
        doc,
        "第二阶段是试点落地与场景打磨阶段，团队将选择家庭、社区、养老机构或校园展示等场景进行验证。一方面收集真实用户的操作反馈和情感反馈，另一方面测试平台在不同设备和不同内容量下的稳定性，并根据试点结果优化话术设计、操作路径和展示风格，使产品更加贴近实际应用。",
    )
    add_paragraph(
        doc,
        "第三阶段是复制推广与合作拓展阶段。在完成典型案例沉淀后，项目将把已有经验抽象为标准化解决方案，例如社区口述史版、养老服务版、校史展陈版等，以模块化方式支持不同单位快速落地。这样既能控制项目复杂度，也有利于在后续商业拓展中形成更高的复用效率。",
    )
    add_picture(doc, charts["roadmap"], "图10 三阶段发展路线图")
    add_heading(doc, "6.3 经营保障机制", 2)
    add_paragraph(
        doc,
        "在经营层面，项目坚持可靠性、低成本、先进性和适用性四项原则。可靠性意味着内容采集顺畅、数据保存稳定、核心流程可恢复；低成本意味着解决方案能够真正服务普通家庭和基层机构；先进性意味着在不增加用户负担的前提下引入 AI、语音和 3D 技术；适用性则意味着产品必须在手机、平板和电脑上都能稳定访问，真正满足现实使用场景。",
    )
    add_paragraph(
        doc,
        "为了支撑上述原则，项目会把“可演示、可落地、可复制”作为经营判断标准。任何新增功能都应围绕这三个目标评估价值，而不是为了技术炫耀而堆叠复杂度。这样的经营思路更符合创业项目早期资源有限的现实，也更利于在比赛环境中展现方案的成熟度和落地意识。",
    )

    add_heading(doc, "七、营销策略", 1)
    add_heading(doc, "7.1 市场进入路径", 2)
    add_paragraph(
        doc,
        "项目的营销策略将围绕“先样板、再传播、后复制”的节奏推进。早期不追求大规模扩张，而是通过若干高质量样板案例建立可信度，例如家庭记忆数字化示范、社区口述史试点、养老机构陪伴活动展示、校园文化路演等。样板案例能够最直观地向外界证明产品的实际价值，也更容易在答辩和推广中形成说服力。",
    )
    add_paragraph(
        doc,
        "在市场进入过程中，家庭用户与机构用户将采取不同话术策略。面向家庭，重点强调“为长辈留住故事、为后代留住根”的情感价值；面向社区、养老机构与学校，重点强调“提升文化记录效率、降低数字化建设门槛、增强展示传播效果”的组织价值。这种分层表达有助于提升不同受众的理解效率和购买意愿。",
    )
    add_heading(doc, "7.2 推广渠道与合作方式", 2)
    add_paragraph(
        doc,
        "推广渠道上，项目将采用“赛事展示、试点合作、媒体传播、活动运营”相结合的方式。赛事和路演能够帮助项目获得评审背书与曝光机会；社区和养老机构试点能够形成真实案例；媒体与短视频传播则可将产品从功能介绍转化为故事传播；而家庭记忆征集、家风故事分享、主题展映等活动，则能够激发用户参与感，增强品牌与情感之间的连接。",
    )
    add_paragraph(
        doc,
        "合作方式上，可优先与社区服务中心、老龄工作组织、学校历史文化部门、地方文化馆及志愿服务团队建立联系。相比单纯销售软件，项目更适合以“方案合作”的形式推进，即围绕一个具体场景交付内容采集、系统展示、成果呈现和简单培训，从而提高合作效率，并降低合作方对新技术的心理门槛。",
    )
    add_picture(doc, charts["marketing"], "图11 营销传播与合作网络图")
    add_heading(doc, "7.3 品牌建设与用户增长", 2)
    add_paragraph(
        doc,
        "品牌建设方面，TimeScape 应突出“温度感、纪念感、陪伴感、传承感”四个关键词，使品牌不只是技术形象，而是能够被理解为一种对家庭和文化有价值的数字服务。视觉表达可以强调柔和而具有时间感的风格，文案表达则注重故事性和真实情感，这将有助于在同类技术型项目中形成差异化辨识度。",
    )
    add_paragraph(
        doc,
        "用户增长方面，项目适合采用“体验带动传播”的方式。因为这类产品的核心说服力并不在功能列表，而在用户真正进入系统后对内容组织方式和展示效果的直观感受。因此，后续推广应重视现场演示、案例视频和可浏览原型，通过强体验来降低用户的理解成本和决策成本。",
    )

    add_heading(doc, "八、财务计划", 1)
    add_heading(doc, "8.1 成本投入规划", 2)
    add_paragraph(
        doc,
        "本项目遵循“轻资产启动、阶段性投入、以验证带动扩张”的财务思路。由于采用浏览器访问和轻量存储架构，系统前期无需昂贵的服务器和数据库投入，资金使用重点主要集中在研发时间、人力成本、测试优化、演示设备和场景推广等方面。相比传统数字展陈项目，这种投入结构更加灵活，也更适合学生团队或初创团队在有限资源下推进产品成熟。",
    )
    add_paragraph(
        doc,
        "在研发阶段，成本主要用于完成核心功能开发与性能调优；在试点阶段，成本将更多投入到场景适配、案例制作、宣传展示与基本运维；在推广阶段，随着合作数量增加，培训、模板制作和长期维护成本会逐步上升，但由于前期技术底座已经沉淀，边际扩展成本仍然相对可控。",
    )
    add_heading(doc, "8.2 收益预测与财务逻辑", 2)
    add_paragraph(
        doc,
        "收益方面，项目初期不以快速盈利为主要目标，而是以形成典型案例和可复制方案为优先。第一年收入来源以试点合作、展示活动和小规模定制服务为主；第二年随着产品稳定度提升和案例增加，可逐步扩大到社区、养老机构和学校等组织客户；第三年则可在标准化模板、部署服务和维护培训上形成更稳定的收入结构。这样的财务路径更符合创新项目“先验证、后复制、再扩张”的成长规律。",
    )
    add_paragraph(
        doc,
        "从整体财务逻辑看，TimeScape 的核心优势在于投入可控、扩展效率高、复制成本低。只要前期能形成具有示范价值的应用案例，后续就可以通过场景迁移和模板复用持续提高产出效率。对于创业比赛而言，这种稳健的财务路径既体现了商业意识，也避免了不切实际的夸大预测，更容易获得评委认可。",
    )
    add_table(
        doc,
        ["项目", "第1年", "第2年", "第3年"],
        [
            ["研发投入", "2万元", "1.5万元", "1万元"],
            ["推广成本", "0.8万元", "1.2万元", "1.5万元"],
            ["运维成本", "0.5万元", "0.8万元", "1万元"],
            ["预计收入", "1万元", "4万元", "8万元"],
            ["预计净收益", "-2.3万元", "0.5万元", "4.5万元"],
        ],
    )
    add_picture(doc, charts["finance"], "图12 财务收入增长示意图")

    add_heading(doc, "九、风险控制", 1)
    add_heading(doc, "9.1 风险识别", 2)
    add_paragraph(
        doc,
        "项目在推进过程中主要面临技术风险、数据风险、用户适配风险和推广风险四类问题。技术风险主要表现为多端适配不充分、内容量增加后 3D 展示性能下降以及访谈流程中可能出现的卡顿与中断；数据风险主要体现在内容丢失、错误覆盖和长期保存机制不足；用户适配风险则集中在老年群体操作习惯与产品逻辑不一致；推广风险主要表现为场景落地周期长、合作方对新方案理解成本较高。",
    )
    add_paragraph(
        doc,
        "这些风险并不意味着项目不可行，而是提示团队在推进时必须坚持小步验证、逐步打磨的节奏。对于创业项目而言，真正危险的并不是存在风险，而是忽视风险的具体来源和演化路径。因此，风险管理应成为项目设计的一部分，而不是在答辩阶段临时补充的表述。",
    )
    add_heading(doc, "9.2 风险应对策略", 2)
    add_paragraph(
        doc,
        "在技术层面，项目将通过模块化开发、多轮测试、关键路径压测和设备兼容性验证来保证系统稳定性，并对展示效果和响应速度进行持续优化。在数据层面，采用本地持久化与备份恢复相结合的思路，确保内容在刷新或重启后可以恢复，降低因误操作或系统异常造成的损失。在用户体验层面，坚持适老化设计原则，使用大字号、短流程、语音优先和清晰反馈来减少学习成本。",
    )
    add_paragraph(
        doc,
        "在市场推进层面，项目坚持“先试点、后复制”的策略，不在早期盲目承诺大规模部署，而是以小范围样板验证效果、积累口碑、优化流程，再逐步扩大合作范围。通过这样的方式，项目既能在资源有限的情况下保持推进效率，也能避免因交付能力不足而影响后续品牌信誉。",
    )
    add_picture(doc, charts["risk"], "图13 风险控制闭环图")
    add_heading(doc, "9.3 数据安全与隐私保护", 2)
    add_paragraph(
        doc,
        "由于项目涉及家庭照片、人生故事、访谈文本和语音内容等敏感信息，数据安全与隐私保护必须作为产品设计的重要前提。项目坚持“先授权、后采集”的原则，在实际应用中应由用户或家庭成员明确知情并同意后再开展内容录入和资料整理，确保口述内容、影像资料和家庭关系信息不会在未经允许的情况下被公开传播或用于无关用途。",
    )
    add_paragraph(
        doc,
        "在技术实现上，系统当前采用本地/轻量持久化保存方案，具备刷新不丢失、重启可恢复的基本能力，并可进一步扩展为内容导出、分类备份与权限控制机制。对于机构场景，可通过建立分级访问、定期备份和人工审核流程降低误删、误传和非授权访问风险。总体而言，项目的目标不是单纯“把内容收上来”，而是在保障可用性的同时，确保记忆资产被安全、克制和有边界地保存与展示。",
    )

    add_heading(doc, "十、附录：运行结果与创新特色", 1)
    add_heading(doc, "10.1 系统运行结果", 2)
    add_paragraph(
        doc,
        "目前，系统已能够完成访谈式记忆采集、内容结构化整理、照片与故事关联展示、基础 3D 空间漫游以及语音交互等核心流程。用户可以在浏览器环境下直接进入访谈页面，完成故事讲述与内容生成，再进入画廊页面进行沉浸式浏览。整体流程逻辑清晰、交互自然、演示效果完整，具备较好的项目展示价值和后续迭代基础。",
    )
    add_paragraph(
        doc,
        "2026年4月8日，项目组对本地运行版本完成了一轮可用性验证，首页“/”、智能访谈页“/interview”、历史访谈页“/interview/history”、访谈详情页“/interview/history/[sessionId]”以及数字画廊页“/gallery”均可正常访问，核心页面流程联通，能够支撑从内容采集、历史查看到画廊展示的完整演示链路。这一验证结果说明，项目已从概念设计进入到可运行原型阶段，具备较强的现场展示和继续开发基础。",
    )
    add_paragraph(
        doc,
        "从应用效果看，系统最突出的优势在于让“故事”真正成为主角。相比单纯展示照片，TimeScape 强调照片背后的叙事信息与情感背景，让记忆内容从静态素材转变为可被理解、可被再次讲述的数字资产。对于比赛展示而言，这一点能够显著增强作品的温度感和说服力。",
    )
    add_heading(doc, "10.2 创新特色总结", 2)
    add_paragraph(
        doc,
        "项目的第一项创新体现在交互方式上。它没有采用传统的表单录入逻辑，而是以自然对话和语音交互为核心，让老年人可以在更接近日常交流的状态下完成内容输入，这实质上解决了数字鸿沟中的关键障碍。第二项创新体现在内容组织上，系统把原本难以管理的口述内容转化为结构化记忆卡片，为后续检索、排序和展示奠定了基础。",
    )
    add_paragraph(
        doc,
        "第三项创新体现在展示方式上。通过 Three.js 构建 3D 时光画廊，平台不再只是“陈列资料”，而是在空间叙事中重建照片、故事与情感之间的关联，让家庭成员拥有更强的沉浸体验和参与感。第四项创新体现在场景拓展上，产品并非局限于家庭相册，而是能够延伸至社区口述史、乡村文化记忆、红色教育、校史建设和养老服务等多个方向，兼具文化价值和推广价值。",
    )
    add_paragraph(
        doc,
        "综合来看，TimeScape 的创新不是单一技术点的堆叠，而是把适老化交互、结构化整理、沉浸式展示和轻量化部署有机结合，形成一条完整而清晰的产品逻辑链。这种创新方式更贴近真实社会需求，也更符合创新创业项目强调“问题导向、场景导向、可落地导向”的评审标准。",
    )
    add_picture(doc, charts["innovation"], "图14 创新价值闭环图")
    add_heading(doc, "10.3 系统运行截图", 2)
    add_paragraph(
        doc,
        "以下截图基于 2026 年 4 月 8 日本地运行版本实际抓取，展示了项目在首页引导、访谈交互、历史访谈记录、单次访谈详情和数字画廊浏览等主要页面上的运行效果。这些截图用于说明系统并非停留在概念设计阶段，而是已经形成可浏览、可演示、可持续迭代的前端原型与核心业务流程。",
    )
    add_picture_if_exists(doc, screenshots["home"], "图15 系统首页运行截图", 14.6)
    add_picture_if_exists(doc, screenshots["interview"], "图16 智能访谈页面运行截图", 14.6)
    add_picture_if_exists(doc, screenshots["history"], "图17 历史访谈页面运行截图", 14.6)
    add_picture_if_exists(doc, screenshots["history_detail"], "图18 单次访谈详情页运行截图", 14.6)
    add_picture_if_exists(doc, screenshots["gallery"], "图19 数字画廊页面运行截图", 14.6)

    doc.save(str(DOCX_PATH))
    print(DOCX_PATH)
    print(f"TEXT_LENGTH={text_length(doc)}")


if __name__ == "__main__":
    build_document()
