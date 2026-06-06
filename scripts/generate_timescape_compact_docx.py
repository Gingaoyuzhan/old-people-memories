from pathlib import Path
import math

from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.shared import Cm, Pt


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "deliverables"
ASSET_DIR = OUT_DIR / "_timescape_compact_assets"
SCREENSHOT_DIR = OUT_DIR / "screenshots"
DOCX_PATH = OUT_DIR / "TimeScape_创业计划书_模板精简版.docx"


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
    for raw in text.split("\n"):
        current = ""
        for ch in raw:
            current += ch
            if len(current) >= limit:
                lines.append(current)
                current = ""
        if current:
            lines.append(current)
    return "\n".join(lines)


def draw_box(draw, xy, text, font, fill, outline="#3b5163"):
    x1, y1, x2, y2 = xy
    draw.rounded_rectangle(xy, radius=18, fill=fill, outline=outline, width=3)
    wrapped = wrap_text(text, max(4, int((x2 - x1) / max(font.size, 1) * 2.05)))
    bbox = draw.multiline_textbbox((0, 0), wrapped, font=font, spacing=6, align="center")
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    draw.multiline_text(
        ((x1 + x2 - text_w) / 2, (y1 + y2 - text_h) / 2),
        wrapped,
        font=font,
        fill="#1d2b33",
        spacing=6,
        align="center",
    )


def draw_arrow(draw, start, end, color="#617689", width=4):
    draw.line([start, end], fill=color, width=width)
    angle = math.atan2(end[1] - start[1], end[0] - start[0])
    arrow_len = 14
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


def create_architecture_diagram(path: Path):
    img = Image.new("RGB", (1700, 1900), "#ffffff")
    draw = ImageDraw.Draw(img)
    title_font = load_font(38, bold=True)
    box_font = load_font(28)
    small_font = load_font(22)
    draw.text((60, 35), "图1  TimeScape系统总体流程图", fill="#203040", font=title_font)

    # main vertical chain
    nodes = [
        ((640, 120, 1080, 230), "长辈口述 / 照片上传", "#66bb6a"),
        ((640, 330, 1080, 440), "智能访谈引导", "#66bb6a"),
        ((640, 540, 1080, 650), "结构化记忆卡片生成", "#66bb6a"),
        ((640, 760, 1080, 870), "轻量存储与精选管理", "#607d8b"),
        ((640, 980, 1080, 1090), "3D时光画廊展示", "#42a5f5"),
        ((640, 1200, 1080, 1310), "家庭共览 / 社区档案应用", "#42a5f5"),
        ((640, 1420, 1080, 1530), "Web端 / 移动端访问", "#8e24aa"),
    ]
    for xy, text, color in nodes:
        draw_box(draw, xy, text, box_font, color)
    for left, right in zip(nodes, nodes[1:]):
        x = (left[0][0] + left[0][2]) // 2
        draw_arrow(draw, (x, left[0][3]), (x, right[0][1]))

    # side labels
    labels = [
        ((1110, 375), "自然语言提问"),
        ((1110, 585), "时间/人物/事件抽取"),
        ((1110, 805), "JSON轻量持久化"),
        ((1110, 1025), "Three.js沉浸展示"),
        ((1110, 1465), "浏览器直接访问"),
    ]
    for pos, text in labels:
        draw.rounded_rectangle((pos[0], pos[1], pos[0] + 260, pos[1] + 48), radius=10, fill="#f1f3f4", outline="#d0d7de")
        draw.text((pos[0] + 16, pos[1] + 10), text, fill="#4a5661", font=small_font)

    # branch nodes from storage/app
    branch_nodes = [
        ((120, 1010, 450, 1100), "精选内容导览", "#fb8c00"),
        ((120, 1180, 450, 1270), "历史访谈回看", "#fb8c00"),
        ((120, 1350, 450, 1440), "社区口述史整理", "#fb8c00"),
        ((1200, 1010, 1540, 1100), "家庭记忆保存", "#26c6da"),
        ((1200, 1180, 1540, 1270), "校史 / 红色教育", "#26c6da"),
        ((1200, 1350, 1540, 1440), "养老服务展示", "#26c6da"),
    ]
    for xy, text, color in branch_nodes:
        draw_box(draw, xy, text, box_font, color)
    branch_start = ((nodes[4][0][0] + nodes[4][0][2]) // 2, nodes[4][0][3])
    for xy, _text, _color in branch_nodes:
        target = ((xy[0] + xy[2]) // 2, xy[1])
        draw_arrow(draw, branch_start, target)

    img.save(path)


def create_collage_one(path: Path):
    sources = [
        ("home.png", "系统首页"),
        ("interview.png", "智能访谈页面"),
        ("history.png", "历史访谈页面"),
    ]
    canvas = Image.new("RGB", (1700, 1250), "#ffffff")
    draw = ImageDraw.Draw(canvas)
    title_font = load_font(38, bold=True)
    cap_font = load_font(24, bold=True)
    draw.text((60, 35), "图2  系统功能展示图", fill="#203040", font=title_font)

    positions = [
        (70, 120, 1020, 670),
        (1080, 120, 1630, 670),
        (70, 730, 1630, 1180),
    ]
    for (name, label), pos in zip(sources, positions):
        img = Image.open(SCREENSHOT_DIR / name).convert("RGB")
        img.thumbnail((pos[2] - pos[0], pos[3] - pos[1]))
        x = pos[0] + ((pos[2] - pos[0]) - img.width) // 2
        y = pos[1] + ((pos[3] - pos[1]) - img.height) // 2
        draw.rounded_rectangle(pos, radius=16, outline="#ccd6dd", width=3, fill="#fafafa")
        canvas.paste(img, (x, y))
        draw.rectangle((pos[0], pos[1] - 46, pos[0] + 220, pos[1] - 6), fill="#111111")
        draw.text((pos[0] + 18, pos[1] - 39), label, fill="#ffffff", font=cap_font)
    canvas.save(path)


def create_collage_two(path: Path):
    sources = [
        ("history-detail.png", "访谈详情与记忆卡片"),
        ("gallery.png", "时光画廊运行页面"),
    ]
    canvas = Image.new("RGB", (1700, 1280), "#ffffff")
    draw = ImageDraw.Draw(canvas)
    title_font = load_font(38, bold=True)
    cap_font = load_font(24, bold=True)
    body_font = load_font(24)
    draw.text((60, 35), "图3  运行页面与展示效果图", fill="#203040", font=title_font)

    positions = [
        (70, 120, 820, 760),
        (880, 120, 1630, 760),
    ]
    for (name, label), pos in zip(sources, positions):
        img = Image.open(SCREENSHOT_DIR / name).convert("RGB")
        img.thumbnail((pos[2] - pos[0], pos[3] - pos[1]))
        x = pos[0] + ((pos[2] - pos[0]) - img.width) // 2
        y = pos[1] + ((pos[3] - pos[1]) - img.height) // 2
        draw.rounded_rectangle(pos, radius=16, outline="#ccd6dd", width=3, fill="#fafafa")
        canvas.paste(img, (x, y))
        draw.rectangle((pos[0], pos[1] - 46, pos[0] + 280, pos[1] - 6), fill="#111111")
        draw.text((pos[0] + 18, pos[1] - 39), label, fill="#ffffff", font=cap_font)

    notes_box = (70, 840, 1630, 1180)
    draw.rounded_rectangle(notes_box, radius=18, outline="#d3dbe2", width=3, fill="#f8fafc")
    text = (
        "运行验证说明：\n"
        "1. 2026年4月8日本地运行验证通过，首页、访谈页、历史页、详情页、画廊页均可正常访问。\n"
        "2. 系统已形成“口述采集—结构化整理—时光画廊展示”的完整原型链路。\n"
        "3. 当前版本适合家庭展示、课程路演、社区试点与作品答辩场景。"
    )
    draw.multiline_text((110, 900), text, fill="#24323d", font=body_font, spacing=18)
    canvas.save(path)


def set_rfonts(run, name="宋体"):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)


def set_run_font(run, name="宋体", size=12, bold=False):
    set_rfonts(run, name)
    run.font.size = Pt(size)
    run.bold = bold


def set_doc_defaults(doc: Document):
    normal = doc.styles["Normal"]
    normal.font.name = "宋体"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "宋体")
    normal.font.size = Pt(12)
    for section in doc.sections:
        section.top_margin = Cm(2.54)
        section.bottom_margin = Cm(2.54)
        section.left_margin = Cm(3.0)
        section.right_margin = Cm(2.5)


def add_title(doc: Document):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(40)
    run = p.add_run("创业计划书（模板精简版）")
    set_run_font(run, "黑体", 20, True)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("TimeScape 时光画廊")
    set_run_font(run, "黑体", 18, True)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("面向老年口述记忆采集与沉浸式展示的数字平台")
    set_run_font(run, "宋体", 13)


def add_heading(doc: Document, text: str):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run(text)
    set_run_font(run, "黑体", 15, True)


def add_paragraph(doc: Document, text: str):
    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Cm(0.74)
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.space_after = Pt(3)
    run = p.add_run(text.strip())
    set_run_font(run, "宋体", 12)


def add_picture(doc: Document, path: Path, caption: str, width_cm: float = 15.8):
    doc.add_picture(str(path), width=Cm(width_cm))
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(caption)
    set_run_font(run, "宋体", 10)


def build_document():
    ensure_dirs()

    chart1 = ASSET_DIR / "compact_architecture.png"
    chart2 = ASSET_DIR / "compact_collage_ui.png"
    chart3 = ASSET_DIR / "compact_collage_runtime.png"
    create_architecture_diagram(chart1)
    create_collage_one(chart2)
    create_collage_two(chart3)

    doc = Document()
    set_doc_defaults(doc)
    add_title(doc)

    add_heading(doc, "一、项目或作品需求与背景")
    add_paragraph(
        doc,
        "在老龄化社会持续加深的背景下，家庭记忆留存与文化传承面临明显断层。许多老年人的人生经历、家庭故事和时代记忆仍停留在口头讲述阶段，缺少系统记录与长期保存手段。根据国家统计局2026年2月28日发布的《中华人民共和国2025年国民经济和社会发展统计公报》，2025年末我国60周岁及以上人口已达32338万人，占全国人口23.0%，这意味着适老化数字记录和情感传承服务具有明确且持续增长的现实需求。",
    )
    add_paragraph(
        doc,
        "与此同时，中共中央办公厅、国务院办公厅于2022年5月22日印发《关于推进实施国家文化数字化战略的意见》，明确提出到“十四五”时期末基本建成文化数字化基础设施和服务平台；国务院办公厅于2024年1月15日印发《关于发展银发经济增进老年人福祉的意见》，提出4个方面26项举措，为适老化数字产品、社区文化服务和智慧养老场景提供了政策窗口。TimeScape 时光画廊正是在这一背景下提出，旨在通过轻量化数字方案解决“记忆难保存、故事难传承、长辈难使用”的现实问题。",
    )

    add_heading(doc, "二、市场或行业痛点")
    add_paragraph(
        doc,
        "当前家庭记忆保存主要依赖纸质相册、手机图库、聊天记录和短视频平台，但这些方式普遍存在内容碎片化、语音与照片分离、时间线混乱、难以长期归档等问题。对于老年用户而言，复杂表单、频繁打字和多级页面切换进一步提高了使用门槛，导致“愿意讲、不会记、难保存”成为常见现象。",
    )
    add_paragraph(
        doc,
        "从机构场景看，社区、养老机构、学校和文化馆对口述史采集、校史整理、红色故事数字化展示都有实际需求，但现有工具要么偏存储、缺少叙事能力，要么偏专业展陈、部署成本高。市场急需一套兼顾适老化交互、内容结构化整理、沉浸式展示和低成本部署的中间型方案。",
    )

    add_heading(doc, "三、产品设计思路（原理）")
    add_paragraph(
        doc,
        "TimeScape 的设计思路可概括为“采集层—处理层—展示层”三层结构。采集层以自然对话、语音输入和照片上传为核心，让长辈像聊天一样讲述经历；处理层通过引导式访谈和关键词提取，将口述内容自动整理为时间、人物、地点、事件等结构化记忆卡片，并采用 JSON 轻量存储完成持久化；展示层基于 Next.js、React 和 Three.js 构建 3D 时光画廊，实现内容导览、历史回看、精选展示和多端访问。",
    )
    add_paragraph(
        doc,
        "在实现上，系统通过浏览器直接访问，无需安装客户端，适合家庭陪伴记录、社区试点和课程路演等场景。整体方案强调“低门槛输入、低成本部署、强情感表达”，使静态照片和零散故事转化为可浏览、可保存、可传播的数字记忆空间。",
    )
    add_picture(doc, chart1, "图1 TimeScape系统总体流程图")

    add_heading(doc, "四、成果展示及描述")
    add_paragraph(
        doc,
        "（一）系统首页与访谈页面已完成运行原型搭建。首页可展示产品定位、功能入口和核心价值，访谈页支持引导式提问、语音/文本记录与交互式回忆采集，能够较好体现适老化访谈逻辑。",
    )
    add_paragraph(
        doc,
        "（二）历史访谈与记忆卡片页面已形成从“讲述”到“整理”的可视化链路。系统可保留历史访谈记录，并在详情页展示结构化记忆内容，为后续回看、精选和展示提供数据基础。",
    )
    add_paragraph(
        doc,
        "（三）时光画廊页面已实现沉浸式展示原型。通过画廊式浏览和重点内容导览，家庭成员能够在统一空间中查看照片、阅读故事并感受时间线关联，增强了记忆展示的故事感和参与感。",
    )
    add_paragraph(
        doc,
        "（四）2026年4月8日，本地运行验证通过，首页“/”、智能访谈页“/interview”、历史访谈页“/interview/history”、访谈详情页“/interview/history/[sessionId]”及数字画廊页“/gallery”均可正常访问，表明项目已从概念设计进入可运行原型阶段。",
    )
    add_picture(doc, chart2, "图2 系统功能展示图")
    add_picture(doc, chart3, "图3 运行页面与展示效果图")

    add_heading(doc, "五、创新与特色")
    add_paragraph(
        doc,
        "一是交互方式创新。项目采用自然对话替代表单录入，显著降低老年用户的数字操作负担。二是内容组织创新。系统可将非结构化口述内容转化为结构化记忆卡片，提升内容沉淀和后续检索效率。三是展示形式创新。基于 3D 时光画廊构建沉浸式浏览体验，使家庭记忆从“存储”升级为“可观看、可讲述、可共享”。四是部署方式创新。系统基于 Web 全栈和 JSON 轻量存储实现，无需昂贵服务器和复杂运维，适合快速演示和场景复制。",
    )

    add_heading(doc, "六、应用价值或产业化前景")
    add_paragraph(
        doc,
        "项目可应用于普通家庭记忆保存、社区口述史建设、养老机构精神关怀、校史整理、红色教育与地方文化传播等多个场景，兼具社会价值与应用价值。对于家庭而言，它提升了代际沟通与情感连接效率；对于机构而言，它提供了低成本、可展示、可持续更新的数字内容工具。",
    )
    add_paragraph(
        doc,
        "从产业化角度看，TimeScape 可进一步形成家庭版、社区版、展馆版等模板化方案，并通过本地部署、内容定制、导览设计、维护培训等方式延伸服务能力。随着银发经济和文化数字化建设持续推进，该项目具备较好的推广前景和场景拓展空间。",
    )

    add_heading(doc, "七、核心团队简介")
    add_paragraph(
        doc,
        "项目团队来自廊坊师范学院电子信息工程学院计算机科学与技术专业，具备前端开发、后端接口、3D 展示、产品策划、测试验证和运营表达等综合能力。队长高榆展负责项目统筹、核心前端实现与答辩展示；李晓晨负责用户调研与交互流程优化；郭子正负责后端逻辑与数据组织；李祖祎负责 3D 展示与视觉表达；李江浩负责测试验证与技术支持；李佳茹负责市场分析与文稿整理。指导老师王顺晔为项目提供技术路线、创新提炼和比赛表达指导。",
    )

    doc.save(str(DOCX_PATH))
    print(DOCX_PATH)


if __name__ == "__main__":
    build_document()
