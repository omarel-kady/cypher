"""
Cypher Egypt – Financial Planning Template Generator
Generates a multi-sheet Excel workbook (EGP currency).
Run: python generate_financial_template.py
"""

from openpyxl import Workbook
from openpyxl.styles import (
    Font, PatternFill, Alignment, Border, Side, numbers
)
from openpyxl.utils import get_column_letter
from openpyxl.chart import BarChart, LineChart, Reference

# ── Palette ──────────────────────────────────────────────────────────────────
C_NAVY      = "1F3864"
C_BLUE      = "2F5496"
C_LBLUE     = "BDD7EE"
C_GOLD      = "C9A84C"
C_GREEN     = "375623"
C_LGREEN    = "E2EFDA"
C_ORANGE    = "C55A11"
C_LORANGE   = "FCE4D6"
C_WHITE     = "FFFFFF"
C_LGRAY     = "F2F2F2"
C_DGRAY     = "595959"
C_YELLOW    = "FFF2CC"

MONTHS = ["Jan","Feb","Mar","Apr","May","Jun",
          "Jul","Aug","Sep","Oct","Nov","Dec"]

# ── Style helpers ─────────────────────────────────────────────────────────────

def fill(hex_color):
    return PatternFill("solid", fgColor=hex_color)

def font(bold=False, color=C_WHITE, size=11, italic=False):
    return Font(bold=bold, color=color, size=size, italic=italic,
                name="Calibri")

def border_thin():
    s = Side(style="thin", color="BFBFBF")
    return Border(left=s, right=s, top=s, bottom=s)

def border_medium():
    s = Side(style="medium", color=C_NAVY)
    return Border(left=s, right=s, top=s, bottom=s)

def align(h="left", v="center", wrap=False):
    return Alignment(horizontal=h, vertical=v, wrap_text=wrap)

def fmt_egp(ws, cell):
    cell.number_format = '#,##0.00 "EGP"'

def fmt_pct(ws, cell):
    cell.number_format = '0.00%'

def fmt_int(ws, cell):
    cell.number_format = '#,##0'


def header_row(ws, row, values, bg=C_NAVY, fg=C_WHITE, start_col=1):
    for i, v in enumerate(values):
        c = ws.cell(row=row, column=start_col + i, value=v)
        c.fill = fill(bg)
        c.font = font(bold=True, color=fg, size=10)
        c.alignment = align("center")
        c.border = border_thin()


def section_title(ws, row, col, text, span=1, bg=C_BLUE):
    c = ws.cell(row=row, column=col, value=text)
    c.fill = fill(bg)
    c.font = font(bold=True, size=11)
    c.alignment = align("left")
    c.border = border_thin()
    if span > 1:
        ws.merge_cells(start_row=row, start_column=col,
                       end_row=row, end_column=col + span - 1)


def data_cell(ws, row, col, value=None, formula=None,
              bg=C_WHITE, fg=C_DGRAY, bold=False,
              number_format=None, wrap=False):
    c = ws.cell(row=row, column=col, value=formula or value)
    c.fill = fill(bg)
    c.font = font(bold=bold, color=fg, size=10)
    c.alignment = align(wrap=wrap)
    c.border = border_thin()
    if number_format:
        c.number_format = number_format
    return c


def egp_cell(ws, row, col, value=None, formula=None,
             bg=C_WHITE, fg=C_DGRAY, bold=False):
    c = data_cell(ws, row, col, value=value, formula=formula,
                  bg=bg, fg=fg, bold=bold,
                  number_format='#,##0.00 "EGP"')
    return c


def set_col_width(ws, col_letter_or_idx, width):
    if isinstance(col_letter_or_idx, int):
        col_letter_or_idx = get_column_letter(col_letter_or_idx)
    ws.column_dimensions[col_letter_or_idx].width = width


def sheet_title(ws, title, subtitle=""):
    ws.merge_cells("A1:N1")
    c = ws["A1"]
    c.value = title
    c.fill = fill(C_NAVY)
    c.font = Font(bold=True, color=C_GOLD, size=16, name="Calibri")
    c.alignment = align("center")
    c.border = border_thin()
    ws.row_dimensions[1].height = 32

    if subtitle:
        ws.merge_cells("A2:N2")
        c2 = ws["A2"]
        c2.value = subtitle
        c2.fill = fill(C_BLUE)
        c2.font = font(italic=True, size=10, color=C_LBLUE)
        c2.alignment = align("center")
        ws.row_dimensions[2].height = 18


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 1 – DASHBOARD
# ═══════════════════════════════════════════════════════════════════════════════

def build_dashboard(wb):
    ws = wb.active
    ws.title = "Dashboard"
    ws.sheet_view.showGridLines = False

    sheet_title(ws, "CYPHER EGYPT – FINANCIAL PLANNING DASHBOARD",
                "Business Financial Model | Currency: Egyptian Pound (EGP)")

    # KPI boxes
    kpis = [
        ("Total Startup Investment", "='Startup Costs'!C40",   C_NAVY),
        ("Monthly Operating Cost",   "='Monthly Ops'!C38",     C_BLUE),
        ("Break-even Units/Month",   "='Break-even'!C12",       C_ORANGE),
        ("Year-1 Revenue (Est.)",    "='Revenue'!O12",          C_GREEN),
        ("Year-1 Net Profit (Est.)", "='P&L'!O19",             C_GREEN),
        ("ROI (%)",                  "='ROI'!C18",             C_GOLD),
    ]

    row = 4
    ws.row_dimensions[3].height = 14

    for i, (label, formula, color) in enumerate(kpis):
        col = (i % 3) * 4 + 1          # columns 1, 5, 9
        if i == 3:
            row += 5

        ws.merge_cells(start_row=row, start_column=col,
                       end_row=row, end_column=col + 2)
        lc = ws.cell(row=row, column=col, value=label)
        lc.fill = fill(color)
        lc.font = font(bold=True, size=10)
        lc.alignment = align("center")
        lc.border = border_thin()

        ws.merge_cells(start_row=row + 1, start_column=col,
                       end_row=row + 3, end_column=col + 2)
        vc = ws.cell(row=row + 1, column=col, value=formula)
        vc.fill = fill(C_LGRAY)
        vc.font = Font(bold=True, color=color, size=18, name="Calibri")
        vc.alignment = align("center", "center")
        vc.border = border_thin()
        vc.number_format = '#,##0.00 "EGP"' if "ROI" not in label else '0.00%'

    # Instructions
    row = 14
    ws.merge_cells(f"A{row}:N{row}")
    ic = ws.cell(row=row, column=1,
                 value="HOW TO USE  ▸  Fill in yellow cells across each sheet. "
                       "Formulas update automatically. All amounts in EGP.")
    ic.fill = fill(C_YELLOW)
    ic.font = Font(bold=True, color=C_ORANGE, size=11, name="Calibri")
    ic.alignment = align("center")
    ic.border = border_thin()

    steps = [
        ("1", "Startup Costs",  "Enter one-time setup expenses"),
        ("2", "Monthly Ops",    "Enter recurring monthly costs"),
        ("3", "Revenue",        "Set price, customers & growth rate"),
        ("4", "Break-even",     "Auto-calculated from Ops & Revenue sheets"),
        ("5", "ROI",            "Auto-calculated – review net profit"),
        ("6", "Cash Flow",      "12-month cash flow projection"),
        ("7", "P&L",            "Profit & Loss statement"),
        ("8", "Sensitivity",    "Scenario analysis (best/base/worst)"),
        ("9", "Funding",        "Capital needs & funding sources"),
    ]

    header_row(ws, row + 1, ["Step", "Sheet", "Action"], C_NAVY, C_WHITE)
    for j, (step, sheet, action) in enumerate(steps):
        r = row + 2 + j
        bg = C_LGRAY if j % 2 == 0 else C_WHITE
        data_cell(ws, r, 1, step,   bg=bg, fg=C_NAVY, bold=True)
        data_cell(ws, r, 2, sheet,  bg=bg, fg=C_BLUE, bold=True)
        data_cell(ws, r, 3, action, bg=bg, fg=C_DGRAY)

    for col, w in zip([1,2,3,4,5,6,7,8,9,10,11,12,13,14],
                      [6,22,28,6,22,28,6,22,28,6,6,6,6,6]):
        set_col_width(ws, col, w)


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 2 – STARTUP COSTS
# ═══════════════════════════════════════════════════════════════════════════════

def build_startup(wb):
    ws = wb.create_sheet("Startup Costs")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "STARTUP COSTS  (One-Time Expenses)",
                "Step 1 of 9  |  Enter all one-time costs to launch your business in Egypt")

    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 38)
    set_col_width(ws, 3, 22)
    set_col_width(ws, 4, 22)
    set_col_width(ws, 5, 30)

    row = 4
    header_row(ws, row, ["", "Item", "Estimated Cost (EGP)",
                          "Actual Cost (EGP)", "Notes"], C_NAVY)

    categories = {
        "A. Business Registration & Legal": [
            ("Commercial Register (سجل تجاري)", 3500, ""),
            ("Tax Card (بطاقة ضريبية)", 500,  ""),
            ("Company Stamp & Notary",     800,  ""),
            ("Legal / Lawyer Fees",        5000, ""),
            ("Trade License (if required)", 2000, ""),
        ],
        "B. Equipment & Tools": [
            ("Computers / Laptops",        25000, ""),
            ("Office Furniture",           15000, ""),
            ("Printers / Scanners",         3000, ""),
            ("Software Licenses",           5000, ""),
            ("Other Equipment",             5000, ""),
        ],
        "C. Product / Service Development": [
            ("R&D / Prototyping",          20000, ""),
            ("Website & Domain",            5000, ""),
            ("App / Platform Development", 30000, ""),
            ("Branding & Design",           8000, ""),
        ],
        "D. Marketing & Launch": [
            ("Initial Marketing Campaign", 10000, ""),
            ("Social Media Setup",          3000, ""),
            ("Printed Materials",           2000, ""),
        ],
        "E. Miscellaneous": [
            ("Security Deposit (Rent)",    10000, ""),
            ("Initial Inventory / Stock",  15000, ""),
            ("Emergency Reserve",           5000, ""),
        ],
    }

    row = 5
    sum_cells = []

    for cat_name, items in categories.items():
        # Category header
        section_title(ws, row, 2, cat_name, span=4, bg=C_BLUE)
        row += 1

        cat_start = row
        for item_name, est, note in items:
            data_cell(ws, row, 2, item_name, bg=C_WHITE, fg=C_DGRAY)
            egp_cell(ws, row, 3, value=est, bg=C_YELLOW)        # user fills
            egp_cell(ws, row, 4, value=None, bg=C_LGRAY)         # actual
            data_cell(ws, row, 5, note, bg=C_WHITE, wrap=True)
            row += 1

        # Sub-total
        sum_ref = f"C{cat_start}:C{row - 1}"
        egp_cell(ws, row, 2, formula=f'=SUM({sum_ref})',
                 bg=C_LBLUE, fg=C_NAVY, bold=True)
        ws.cell(row=row, column=2).value = f"Subtotal – {cat_name.split('.')[0].strip()}"
        egp_cell(ws, row, 3, formula=f'=SUM({sum_ref})',
                 bg=C_LBLUE, fg=C_NAVY, bold=True)
        egp_cell(ws, row, 4,
                 formula=f'=SUM(D{cat_start}:D{row - 1})',
                 bg=C_LBLUE, fg=C_NAVY, bold=True)
        ws.cell(row=row, column=2).value = f"  Subtotal"
        sum_cells.append(f"C{row}")
        row += 2

    # Grand total
    section_title(ws, row, 2, "TOTAL STARTUP INVESTMENT", span=1, bg=C_NAVY)
    egp_cell(ws, row, 3,
             formula="=" + "+".join(sum_cells),
             bg=C_GOLD, fg=C_NAVY, bold=True)
    egp_cell(ws, row, 4,
             formula="=SUM(D5:D" + str(row - 1) + ")",
             bg=C_GOLD, fg=C_NAVY, bold=True)
    ws.row_dimensions[row].height = 22

    # Note row
    row += 2
    ws.merge_cells(f"B{row}:E{row}")
    nc = ws.cell(row=row, column=2,
                 value="💡 Tip: Yellow cells are editable. "
                       "Egyptian commercial registration takes 3–7 business days on average.")
    nc.fill = fill(C_YELLOW)
    nc.font = font(italic=True, color=C_ORANGE, size=9)
    nc.alignment = align(wrap=True)


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 3 – MONTHLY OPERATING COSTS
# ═══════════════════════════════════════════════════════════════════════════════

def build_monthly_ops(wb):
    ws = wb.create_sheet("Monthly Ops")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "MONTHLY OPERATING COSTS",
                "Step 2 of 9  |  Enter recurring monthly expenses")

    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 38)
    set_col_width(ws, 3, 22)
    set_col_width(ws, 4, 30)

    header_row(ws, 4, ["", "Cost Item", "Monthly Amount (EGP)", "Notes"], C_NAVY)

    categories = {
        "Rent & Utilities": [
            ("Office / Warehouse Rent",         8000,  "Cairo avg. EGP 6k–15k/mo"),
            ("Electricity",                      1500,  ""),
            ("Water",                             300,  ""),
            ("Internet & Telephone",              500,  ""),
        ],
        "Salaries & HR": [
            ("Founder / Owner Salary",          10000, ""),
            ("Employee 1 – Salary",              6000, ""),
            ("Employee 2 – Salary",              5000, ""),
            ("Social Insurance (NSSF ~11%)",     2310, "=C9*0.11 approx."),
            ("Part-time / Freelancers",          3000, ""),
        ],
        "Raw Materials / COGS": [
            ("Raw Materials / Inventory",        15000, ""),
            ("Packaging",                         2000, ""),
            ("Shipping / Logistics",              1500, ""),
        ],
        "Marketing & Sales": [
            ("Digital Advertising (Meta/Google)",  3000, ""),
            ("Content Creation",                   1500, ""),
            ("Sales Commission",                   2000, ""),
        ],
        "Administrative": [
            ("Accounting / Bookkeeping",           1500, ""),
            ("Software Subscriptions",              500, ""),
            ("Miscellaneous / Petty Cash",         1000, ""),
        ],
    }

    row = 5
    sum_cells = []

    for cat_name, items in categories.items():
        section_title(ws, row, 2, cat_name, span=2, bg=C_BLUE)
        row += 1
        cat_start = row
        for item_name, est, note in items:
            data_cell(ws, row, 2, item_name, bg=C_WHITE, fg=C_DGRAY)
            egp_cell(ws, row, 3, value=est, bg=C_YELLOW)
            data_cell(ws, row, 4, note, bg=C_WHITE, wrap=True)
            row += 1
        # Subtotal
        sum_ref = f"C{cat_start}:C{row - 1}"
        st = ws.cell(row=row, column=2, value="  Subtotal")
        st.fill = fill(C_LBLUE); st.font = font(bold=True, color=C_NAVY, size=10)
        st.border = border_thin()
        egp_cell(ws, row, 3, formula=f"=SUM({sum_ref})",
                 bg=C_LBLUE, fg=C_NAVY, bold=True)
        sum_cells.append(f"C{row}")
        row += 2

    # Total
    section_title(ws, row, 2, "TOTAL MONTHLY OPERATING COST", span=1, bg=C_NAVY)
    egp_cell(ws, row, 3,
             formula="=" + "+".join(sum_cells),
             bg=C_GOLD, fg=C_NAVY, bold=True)
    ws.row_dimensions[row].height = 22

    # Fixed vs variable note
    row += 2
    ws.merge_cells(f"B{row}:D{row}")
    nc = ws.cell(row=row, column=2,
                 value="💡 Fixed costs: Rent, Salaries, Subscriptions  |  "
                       "Variable costs: Materials, Shipping, Commissions")
    nc.fill = fill(C_YELLOW)
    nc.font = font(italic=True, color=C_ORANGE, size=9)
    nc.alignment = align(wrap=True)


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 4 – REVENUE FORECAST (12 months)
# ═══════════════════════════════════════════════════════════════════════════════

def build_revenue(wb):
    ws = wb.create_sheet("Revenue")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "12-MONTH REVENUE FORECAST",
                "Step 3 of 9  |  Yellow cells are editable – formulas auto-calculate")

    # Assumptions block
    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 32)
    for c in range(3, 16):
        set_col_width(ws, c, 13)

    section_title(ws, 4, 2, "ASSUMPTIONS", span=4, bg=C_NAVY)
    assumptions = [
        ("Selling Price per Unit (EGP)",    500,   "B5"),
        ("Variable Cost per Unit (EGP)",    200,   "B6"),
        ("Starting Customers (Month 1)",     30,   "B7"),
        ("Monthly Growth Rate (%)",        0.10,   "B8"),
    ]
    for i, (label, val, ref) in enumerate(assumptions):
        r = 5 + i
        data_cell(ws, r, 2, label, bg=C_LGRAY, fg=C_DGRAY, bold=True)
        c = ws.cell(row=r, column=3, value=val)
        c.fill = fill(C_YELLOW)
        c.font = Font(bold=True, color=C_NAVY, size=11, name="Calibri")
        c.border = border_thin()
        c.alignment = align("center")
        if "Rate" in label:
            c.number_format = "0%"
        else:
            c.number_format = '#,##0.00 "EGP"' if "EGP" in label else "#,##0"

    # Table header
    row = 10
    headers = ["", ""] + MONTHS + ["YEAR TOTAL"]
    header_row(ws, row, headers, C_NAVY, C_WHITE)

    rows_def = [
        ("Customers / Month",        "#,##0",           None),
        ("Revenue (EGP)",            '#,##0.00 "EGP"',  None),
        ("Variable Costs (EGP)",     '#,##0.00 "EGP"',  None),
        ("Gross Profit (EGP)",       '#,##0.00 "EGP"',  None),
        ("Gross Margin (%)",         "0.00%",           None),
    ]

    # Row 11: Customers
    r = 11
    label_c = ws.cell(row=r, column=2, value="Customers / Month")
    label_c.fill = fill(C_LGRAY); label_c.font = font(bold=True, color=C_NAVY, size=10)
    label_c.border = border_thin()

    for m in range(12):
        col = 3 + m
        if m == 0:
            formula = "=$C$7"
        else:
            prev_col = get_column_letter(col - 1)
            formula = f"=ROUND({prev_col}{r}*(1+$C$8),0)"
        c = ws.cell(row=r, column=col, value=formula)
        c.fill = fill(C_LGREEN if m % 2 == 0 else C_WHITE)
        c.font = font(color=C_DGRAY, size=10)
        c.border = border_thin()
        c.alignment = align("center")
        c.number_format = "#,##0"
    # Year total
    c = ws.cell(row=r, column=15, value=f"=SUM(C{r}:N{r})")
    c.fill = fill(C_LBLUE); c.font = font(bold=True, color=C_NAVY, size=10)
    c.border = border_thin(); c.alignment = align("center")
    c.number_format = "#,##0"

    # Row 12: Revenue
    r = 12
    label_c = ws.cell(row=r, column=2, value="Revenue (EGP)")
    label_c.fill = fill(C_LGRAY); label_c.font = font(bold=True, color=C_NAVY, size=10)
    label_c.border = border_thin()
    for m in range(12):
        col = 3 + m
        col_l = get_column_letter(col)
        c = ws.cell(row=r, column=col, value=f"={col_l}11*$C$5")
        c.fill = fill(C_LGREEN if m % 2 == 0 else C_WHITE)
        c.font = font(color=C_DGRAY, size=10)
        c.border = border_thin(); c.alignment = align("center")
        c.number_format = '#,##0.00 "EGP"'
    c = ws.cell(row=r, column=15, value=f"=SUM(C{r}:N{r})")
    c.fill = fill(C_LBLUE); c.font = font(bold=True, color=C_NAVY, size=10)
    c.border = border_thin(); c.alignment = align("center")
    c.number_format = '#,##0.00 "EGP"'

    # Row 13: Variable Costs
    r = 13
    label_c = ws.cell(row=r, column=2, value="Variable Costs (EGP)")
    label_c.fill = fill(C_LGRAY); label_c.font = font(bold=True, color=C_NAVY, size=10)
    label_c.border = border_thin()
    for m in range(12):
        col = 3 + m
        col_l = get_column_letter(col)
        c = ws.cell(row=r, column=col, value=f"={col_l}11*$C$6")
        c.fill = fill(C_LORANGE if m % 2 == 0 else C_WHITE)
        c.font = font(color=C_DGRAY, size=10)
        c.border = border_thin(); c.alignment = align("center")
        c.number_format = '#,##0.00 "EGP"'
    c = ws.cell(row=r, column=15, value=f"=SUM(C{r}:N{r})")
    c.fill = fill(C_LBLUE); c.font = font(bold=True, color=C_NAVY, size=10)
    c.border = border_thin(); c.alignment = align("center")
    c.number_format = '#,##0.00 "EGP"'

    # Row 14: Gross Profit
    r = 14
    label_c = ws.cell(row=r, column=2, value="Gross Profit (EGP)")
    label_c.fill = fill(C_LGRAY); label_c.font = font(bold=True, color=C_NAVY, size=10)
    label_c.border = border_thin()
    for m in range(12):
        col = 3 + m
        col_l = get_column_letter(col)
        c = ws.cell(row=r, column=col, value=f"={col_l}12-{col_l}13")
        c.fill = fill(C_LGREEN if m % 2 == 0 else C_WHITE)
        c.font = font(bold=True, color=C_GREEN, size=10)
        c.border = border_thin(); c.alignment = align("center")
        c.number_format = '#,##0.00 "EGP"'
    c = ws.cell(row=r, column=15, value=f"=SUM(C{r}:N{r})")
    c.fill = fill(C_GOLD); c.font = font(bold=True, color=C_NAVY, size=10)
    c.border = border_thin(); c.alignment = align("center")
    c.number_format = '#,##0.00 "EGP"'

    # Row 15: Gross Margin
    r = 15
    label_c = ws.cell(row=r, column=2, value="Gross Margin (%)")
    label_c.fill = fill(C_LGRAY); label_c.font = font(bold=True, color=C_NAVY, size=10)
    label_c.border = border_thin()
    for m in range(12):
        col = 3 + m
        col_l = get_column_letter(col)
        c = ws.cell(row=r, column=col, value=f"=IF({col_l}12=0,0,{col_l}14/{col_l}12)")
        c.fill = fill(C_LGRAY if m % 2 == 0 else C_WHITE)
        c.font = font(color=C_DGRAY, size=10)
        c.border = border_thin(); c.alignment = align("center")
        c.number_format = "0.00%"
    c = ws.cell(row=r, column=15, value=f"=IF(O12=0,0,O14/O12)")
    c.fill = fill(C_LBLUE); c.font = font(bold=True, color=C_NAVY, size=10)
    c.border = border_thin(); c.alignment = align("center")
    c.number_format = "0.00%"

    # Chart – Revenue
    chart = BarChart()
    chart.type = "col"
    chart.title = "Monthly Revenue vs. Variable Costs (EGP)"
    chart.y_axis.title = "EGP"
    chart.x_axis.title = "Month"
    chart.style = 10
    chart.width = 26
    chart.height = 14

    all_data = Reference(ws, min_col=3, max_col=14, min_row=12, max_row=13)
    cats     = Reference(ws, min_col=3, max_col=14, min_row=10, max_row=10)
    chart.add_data(all_data, from_rows=True, titles_from_data=False)
    chart.set_categories(cats)
    ws.add_chart(chart, "B17")


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 5 – BREAK-EVEN ANALYSIS
# ═══════════════════════════════════════════════════════════════════════════════

def build_breakeven(wb):
    ws = wb.create_sheet("Break-even")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "BREAK-EVEN ANALYSIS  نقطة التعادل",
                "Step 4 of 9  |  How many units must you sell before you profit?")

    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 38)
    set_col_width(ws, 3, 22)
    set_col_width(ws, 4, 30)

    section_title(ws, 4, 2, "INPUTS (auto-linked to other sheets)", span=2, bg=C_NAVY)

    inputs = [
        ("Fixed Costs / Month (EGP)",          "='Monthly Ops'!C38",         True),
        ("Selling Price per Unit (EGP)",        "='Revenue'!C5",              True),
        ("Variable Cost per Unit (EGP)",        "='Revenue'!C6",              True),
        ("Contribution Margin (EGP/unit)",      "=C6-C7",                         False),
        ("Contribution Margin Ratio",           "=IF(C6=0,0,(C6-C7)/C6)",         False),
    ]

    row = 5
    for label, formula, editable in inputs:
        data_cell(ws, row, 2, label, bg=C_LGRAY, fg=C_DGRAY, bold=True)
        c = ws.cell(row=row, column=3, value=formula)
        c.fill = fill(C_YELLOW if editable else C_WHITE)
        c.font = font(bold=not editable, color=C_NAVY if not editable else C_DGRAY, size=11)
        c.border = border_thin()
        c.alignment = align("center")
        if "Ratio" in label:
            c.number_format = "0.00%"
        else:
            c.number_format = '#,##0.00 "EGP"'
        row += 1

    section_title(ws, row + 1, 2, "BREAK-EVEN RESULTS", span=2, bg=C_NAVY)
    row += 2

    results = [
        ("Break-even Units / Month",  "=IF(C8=0,\"N/A\",CEILING(C5/C8,1))"),
        ("Break-even Revenue / Month","=IF(C12=\"N/A\",\"N/A\",C12*C6)"),
        ("Break-even Days in Month",  "=IF(C12=\"N/A\",\"N/A\",C12/30)"),
    ]

    for label, formula in results:
        data_cell(ws, row, 2, label, bg=C_LGRAY, fg=C_DGRAY, bold=True)
        c = ws.cell(row=row, column=3, value=formula)
        c.fill = fill(C_GOLD)
        c.font = Font(bold=True, color=C_NAVY, size=14, name="Calibri")
        c.border = border_medium()
        c.alignment = align("center")
        if "Revenue" in label:
            c.number_format = '#,##0.00 "EGP"'
        ws.row_dimensions[row].height = 24
        row += 1

    # Sensitivity table
    row += 2
    section_title(ws, row, 2, "SENSITIVITY TABLE  (Units Needed at Different Prices)",
                  span=5, bg=C_BLUE)
    row += 1

    prices = [300, 400, 500, 600, 700, 800, 1000]
    header_row(ws, row, [""] + [f"Price: {p} EGP" for p in prices], C_NAVY)
    row += 1

    vc_values = [100, 150, 200, 250, 300]
    for vc in vc_values:
        data_cell(ws, row, 2, f"VC = {vc} EGP", bg=C_LGRAY, fg=C_NAVY, bold=True)
        for j, price in enumerate(prices):
            cm = price - vc
            bg = C_LGREEN if cm > 0 else C_LORANGE
            val = f"=CEILING($C$5/{cm},1)" if cm > 0 else "N/A"
            c = ws.cell(row=row, column=3 + j,
                        value=val if cm > 0 else "N/A")
            c.fill = fill(bg)
            c.font = font(color=C_DGRAY, size=10)
            c.border = border_thin()
            c.alignment = align("center")
            if cm > 0:
                c.number_format = "#,##0"
        row += 1

    for col, w in enumerate([4, 38, 16, 16, 16, 16, 16, 16, 16], 1):
        set_col_width(ws, col, w)


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 6 – ROI
# ═══════════════════════════════════════════════════════════════════════════════

def build_roi(wb):
    ws = wb.create_sheet("ROI")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "RETURN ON INVESTMENT (ROI)",
                "Step 5 of 9  |  ROI = (Net Profit ÷ Total Investment) × 100")

    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 38)
    set_col_width(ws, 3, 22)
    set_col_width(ws, 4, 28)

    section_title(ws, 4, 2, "INVESTMENT SUMMARY", span=2, bg=C_NAVY)
    items = [
        ("Total Startup Investment (EGP)",   "='Startup Costs'!C40"),
        ("Total Monthly Operating Cost",     "='Monthly Ops'!C38"),
        ("Number of Months in Plan",         12),
        ("Total Operating Cost (Year 1)",    "=C7*C6"),
        ("Total Investment (Year 1)",        "=C5+C8"),
    ]
    row = 5
    for label, val in items:
        data_cell(ws, row, 2, label, bg=C_LGRAY, fg=C_DGRAY, bold=True)
        c = ws.cell(row=row, column=3, value=val)
        c.fill = fill(C_YELLOW if isinstance(val, int) else C_WHITE)
        c.font = font(bold=True, color=C_NAVY, size=11)
        c.border = border_thin()
        c.alignment = align("center")
        if isinstance(val, str) and "Months" not in label:
            c.number_format = '#,##0.00 "EGP"'
        row += 1

    section_title(ws, row + 1, 2, "REVENUE & PROFIT SUMMARY", span=2, bg=C_NAVY)
    row += 2
    items2 = [
        ("Year-1 Total Revenue (EGP)",  "='Revenue'!O12"),
        ("Year-1 Total Variable Costs", "='Revenue'!O13"),
        ("Year-1 Total Fixed Costs",    "=C8"),
        ("Year-1 Net Profit (EGP)",     "=C12-C13-C14"),
    ]
    for label, val in items2:
        data_cell(ws, row, 2, label, bg=C_LGRAY, fg=C_DGRAY, bold=True)
        c = ws.cell(row=row, column=3, value=val)
        c.fill = fill(C_LGREEN)
        c.font = font(bold=True, color=C_GREEN, size=11)
        c.border = border_thin()
        c.alignment = align("center")
        c.number_format = '#,##0.00 "EGP"'
        row += 1

    # ROI
    section_title(ws, row + 1, 2, "ROI CALCULATION", span=2, bg=C_NAVY)
    row += 2

    ws.row_dimensions[row].height = 30
    data_cell(ws, row, 2, "ROI (%)", bg=C_NAVY, fg=C_WHITE, bold=True)
    c = ws.cell(row=row, column=3,
                value="=IF(C9=0,0,C15/C9)")
    c.fill = fill(C_GOLD)
    c.font = Font(bold=True, color=C_NAVY, size=20, name="Calibri")
    c.border = border_medium()
    c.alignment = align("center", "center")
    c.number_format = "0.00%"

    row += 2
    ws.row_dimensions[row].height = 24
    data_cell(ws, row, 2, "Payback Period (Months)", bg=C_LGRAY, fg=C_DGRAY, bold=True)
    c = ws.cell(row=row, column=3,
                value="=IF(C15<=0,\"Not profitable yet\",C9/C15*12)")
    c.fill = fill(C_LBLUE)
    c.font = Font(bold=True, color=C_BLUE, size=14, name="Calibri")
    c.border = border_medium()
    c.alignment = align("center", "center")

    row += 2
    ws.merge_cells(f"B{row}:D{row}")
    nc = ws.cell(row=row, column=2,
                 value="💡 A positive ROI means the business is profitable. "
                       "Egyptian market benchmark: target ROI > 20% in Year 1.")
    nc.fill = fill(C_YELLOW)
    nc.font = font(italic=True, color=C_ORANGE, size=9)
    nc.alignment = align(wrap=True)


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 7 – CASH FLOW FORECAST
# ═══════════════════════════════════════════════════════════════════════════════

def build_cashflow(wb):
    ws = wb.create_sheet("Cash Flow")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "12-MONTH CASH FLOW FORECAST",
                "Step 6 of 9  |  Track money in vs. money out each month")

    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 30)
    for c in range(3, 16):
        set_col_width(ws, c, 13)

    # Opening balance
    row = 4
    section_title(ws, row, 2, "Opening Cash Balance (Month 1 – EGP)", span=2, bg=C_NAVY)
    c_ob = ws.cell(row=row, column=4, value=50000)
    c_ob.fill = fill(C_YELLOW)
    c_ob.font = Font(bold=True, color=C_NAVY, size=12, name="Calibri")
    c_ob.border = border_thin()
    c_ob.number_format = '#,##0.00 "EGP"'

    row = 6
    header_row(ws, row, ["", ""] + MONTHS + ["TOTAL"], C_NAVY)

    rows_def = [
        # label, formula_pattern (use {col} for current col letter, {prev} for prev)
        ("Cash Inflows", None, C_BLUE, True),
        ("  Revenue",         "='Revenue'!{col}12", C_WHITE, False),
        ("  Other Income",    None,                     C_WHITE, False),
        ("TOTAL INFLOWS",     "={col}8+{col}9",         C_LGREEN, True),
        ("Cash Outflows", None, C_BLUE, True),
        ("  Fixed Costs",     "='Monthly Ops'!$C$22",C_WHITE, False),
        ("  Variable Costs",  "='Revenue'!{col}13",  C_WHITE, False),
        ("  Startup Costs",   "=IF({col_idx}=3,'Startup Costs'!C28,0)", C_WHITE, False),
        ("TOTAL OUTFLOWS",    "={col}12+{col}13+{col}14",C_LORANGE, True),
        ("NET CASH FLOW",     "={col}10-{col}15",       C_LGREEN, True),
        ("Closing Balance",   None,                      C_GOLD, True),
    ]

    data_rows = {}
    r = row + 1
    for i, (label, _, bg, bold) in enumerate(rows_def):
        data_cell(ws, r, 2, label, bg=bg, fg=C_NAVY if bold else C_DGRAY,
                  bold=bold)
        data_rows[label.strip()] = r
        r += 1

    # Fill monthly data
    inflow_r    = data_rows["Revenue"]
    other_r     = data_rows["Other Income"]
    total_in_r  = data_rows["TOTAL INFLOWS"]
    fixed_r     = data_rows["Fixed Costs"]
    var_r       = data_rows["Variable Costs"]
    startup_r   = data_rows["Startup Costs"]
    total_out_r = data_rows["TOTAL OUTFLOWS"]
    net_r       = data_rows["NET CASH FLOW"]
    close_r     = data_rows["Closing Balance"]

    for m in range(12):
        col = 3 + m
        col_l = get_column_letter(col)

        def mc(row, formula, bg=C_WHITE, bold=False, fmt='#,##0.00 "EGP"'):
            c = ws.cell(row=row, column=col, value=formula)
            c.fill = fill(bg)
            c.font = font(bold=bold, color=C_DGRAY if not bold else C_NAVY, size=10)
            c.border = border_thin()
            c.alignment = align("center")
            c.number_format = fmt
            return c

        mc(inflow_r,  f"='Revenue'!{col_l}12")
        mc(other_r,   None, bg=C_YELLOW)
        mc(total_in_r, f"={col_l}{inflow_r}+{col_l}{other_r}", bg=C_LGREEN, bold=True)
        mc(fixed_r,   f"='Monthly Ops'!$C$38")
        mc(var_r,     f"='Revenue'!{col_l}13")
        mc(startup_r, "='Startup Costs'!C40" if m == 0 else "=0")
        mc(total_out_r, f"={col_l}{fixed_r}+{col_l}{var_r}+{col_l}{startup_r}",
           bg=C_LORANGE, bold=True)
        mc(net_r,     f"={col_l}{total_in_r}-{col_l}{total_out_r}",
           bg=C_LGREEN, bold=True)

        if m == 0:
            mc(close_r, f"=$D$4+{col_l}{net_r}", bg=C_GOLD, bold=True)
        else:
            prev_col_l = get_column_letter(col - 1)
            mc(close_r, f"={prev_col_l}{close_r}+{col_l}{net_r}", bg=C_GOLD, bold=True)

    # Totals column
    for r_label, row_r in [
        ("Revenue", inflow_r), ("TOTAL INFLOWS", total_in_r),
        ("Fixed Costs", fixed_r), ("TOTAL OUTFLOWS", total_out_r),
        ("NET CASH FLOW", net_r)
    ]:
        c = ws.cell(row=row_r, column=15,
                    value=f"=SUM(C{row_r}:N{row_r})")
        c.fill = fill(C_LBLUE)
        c.font = font(bold=True, color=C_NAVY, size=10)
        c.border = border_thin()
        c.alignment = align("center")
        c.number_format = '#,##0.00 "EGP"'

    # Line chart – closing balance
    chart = LineChart()
    chart.title = "Monthly Closing Balance (EGP)"
    chart.y_axis.title = "EGP"
    chart.x_axis.title = "Month"
    chart.style = 10
    chart.width = 26
    chart.height = 14

    data_ref = Reference(ws, min_col=3, max_col=14,
                         min_row=close_r, max_row=close_r)
    cats_ref = Reference(ws, min_col=3, max_col=14,
                         min_row=row, max_row=row)
    chart.add_data(data_ref, from_rows=True)
    chart.set_categories(cats_ref)
    ws.add_chart(chart, f"B{close_r + 3}")


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 8 – P&L STATEMENT
# ═══════════════════════════════════════════════════════════════════════════════

def build_pnl(wb):
    ws = wb.create_sheet("P&L")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "PROFIT & LOSS STATEMENT",
                "Step 7 of 9  |  Income Statement – 12-month summary")

    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 32)
    for c in range(3, 16):
        set_col_width(ws, c, 13)

    row = 4
    header_row(ws, row, ["", ""] + MONTHS + ["ANNUAL"], C_NAVY)

    pnl_rows = [
        ("REVENUE",          None,  C_BLUE,    True),
        ("  Sales Revenue",  "='Revenue'!{col}12", C_WHITE, False),
        ("  Other Income",   None,              C_WHITE, False),
        ("TOTAL REVENUE",    "={col}6+{col}7",  C_LGREEN, True),
        ("",                 None,              C_WHITE, False),
        ("COST OF GOODS SOLD", None,            C_ORANGE, True),
        ("  Variable Costs", "='Revenue'!{col}13", C_WHITE, False),
        ("GROSS PROFIT",     "={col}8-{col}12", C_LGREEN, True),
        ("",                 None,              C_WHITE, False),
        ("OPERATING EXPENSES", None,            C_ORANGE, True),
        ("  Fixed Operating Costs", "='Monthly Ops'!$C$22", C_WHITE, False),
        ("EBITDA",           "={col}13-{col}17", C_LGREEN, True),
        ("",                 None,              C_WHITE, False),
        ("  Tax (20% – Egypt Corp Tax)", "=MAX(0,{col}18*0.20)", C_WHITE, False),
        ("NET PROFIT / LOSS","={col}18-{col}21", C_GOLD, True),
        ("",                 None,              C_WHITE, False),
        ("NET MARGIN (%)",   "=IF({col}8=0,0,{col}22/{col}8)", C_LGRAY, False),
    ]

    data_rows = {}
    r = row + 1
    for label, _, bg, bold in pnl_rows:
        data_cell(ws, r, 2, label, bg=bg,
                  fg=C_NAVY if bold else C_DGRAY, bold=bold)
        data_rows[label.strip()] = r
        r += 1

    for m in range(12):
        col = 3 + m
        col_l = get_column_letter(col)

        def mc(row_r, formula, bg=C_WHITE, bold=False,
               fmt='#,##0.00 "EGP"'):
            if formula is None:
                c = ws.cell(row=row_r, column=col, value=None)
            else:
                c = ws.cell(row=row_r, column=col,
                            value=formula.replace("{col}", col_l))
            c.fill = fill(bg)
            c.font = font(bold=bold,
                          color=C_NAVY if bold else C_DGRAY, size=10)
            c.border = border_thin()
            c.alignment = align("center")
            c.number_format = fmt
            return c

        rev_r   = data_rows["Sales Revenue"]
        oi_r    = data_rows["Other Income"]
        tr_r    = data_rows["TOTAL REVENUE"]
        vc_r    = data_rows["Variable Costs"]
        gp_r    = data_rows["GROSS PROFIT"]
        fc_r    = data_rows["Fixed Operating Costs"]
        ebit_r  = data_rows["EBITDA"]
        tax_r   = data_rows["Tax (20% – Egypt Corp Tax)"]
        np_r    = data_rows["NET PROFIT / LOSS"]
        nm_r    = data_rows["NET MARGIN (%)"]

        mc(rev_r,  f"='Revenue'!{col_l}12")
        mc(oi_r,   None, bg=C_YELLOW)
        mc(tr_r,   f"={col_l}{rev_r}+{col_l}{oi_r}", bg=C_LGREEN, bold=True)
        mc(vc_r,   f"='Revenue'!{col_l}13")
        mc(gp_r,   f"={col_l}{tr_r}-{col_l}{vc_r}", bg=C_LGREEN, bold=True)
        mc(fc_r,   f"='Monthly Ops'!$C$38")
        mc(ebit_r, f"={col_l}{gp_r}-{col_l}{fc_r}", bg=C_LGREEN, bold=True)
        mc(tax_r,  f"=MAX(0,{col_l}{ebit_r}*0.20)")
        mc(np_r,   f"={col_l}{ebit_r}-{col_l}{tax_r}", bg=C_GOLD, bold=True)
        mc(nm_r,   f"=IF({col_l}{tr_r}=0,0,{col_l}{np_r}/{col_l}{tr_r})",
           fmt="0.00%")

    # Totals
    for key_label, row_r in data_rows.items():
        if key_label in ("TOTAL REVENUE", "GROSS PROFIT", "EBITDA",
                         "NET PROFIT / LOSS", "Sales Revenue", "Variable Costs",
                         "Fixed Operating Costs", "Tax (20% – Egypt Corp Tax)"):
            c = ws.cell(row=row_r, column=15,
                        value=f"=SUM(C{row_r}:N{row_r})")
            c.fill = fill(C_LBLUE)
            c.font = font(bold=True, color=C_NAVY, size=10)
            c.border = border_thin()
            c.alignment = align("center")
            c.number_format = '#,##0.00 "EGP"'


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 9 – SENSITIVITY ANALYSIS
# ═══════════════════════════════════════════════════════════════════════════════

def build_sensitivity(wb):
    ws = wb.create_sheet("Sensitivity")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "SENSITIVITY ANALYSIS  (Scenario Planning)",
                "Step 8 of 9  |  What if sales drop or costs rise?")

    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 32)
    for c in range(3, 8):
        set_col_width(ws, c, 18)

    row = 4
    header_row(ws, row, ["", "Metric",
                          "Worst Case (-30%)", "Base Case", "Best Case (+30%)"],
               C_NAVY)

    # All base refs use external sheet references only — no derived formulas
    # that would create circular refs when worst/best multiply them.
    base_refs = {
        "Monthly Revenue (EGP)":     "='Revenue'!C12",
        "Monthly Variable Costs":    "='Revenue'!C13",
        "Monthly Fixed Costs":       "='Monthly Ops'!C38",
        "Gross Profit (EGP)":        "='Revenue'!C14",
        "Net Profit / Month (EGP)":  "='Revenue'!C14-'Monthly Ops'!C38",
        "Break-even Units":          "='Break-even'!C12",
    }
    # Which metrics go DOWN in worst case (revenue/profit) vs UP (costs)
    down_in_worst = {"Monthly Revenue", "Gross Profit", "Net Profit", "Break-even"}

    row = 5
    for label, base_f in base_refs.items():
        data_cell(ws, row, 2, label, bg=C_LGRAY, fg=C_DGRAY, bold=True)

        # Base in column D — only external references, never self-referential
        cb = ws.cell(row=row, column=4, value=base_f)
        cb.fill = fill(C_LBLUE); cb.font = font(color=C_NAVY, bold=True, size=10)
        cb.border = border_thin(); cb.alignment = align("center")

        is_down = any(k in label for k in down_in_worst)
        num_fmt = "#,##0" if "Break-even" in label else '#,##0.00 "EGP"'

        cb.number_format = num_fmt

        # Worst (col C) and Best (col E) reference the Base (col D) → no circular ref
        wf   = f"=D{row}*0.70" if is_down else f"=D{row}*1.30"
        bf2  = f"=D{row}*1.30" if is_down else f"=D{row}*0.70"

        cw = ws.cell(row=row, column=3, value=wf)
        cw.fill = fill(C_LORANGE); cw.font = font(color=C_ORANGE, bold=True, size=10)
        cw.border = border_thin(); cw.alignment = align("center")
        cw.number_format = num_fmt

        cbest = ws.cell(row=row, column=5, value=bf2)
        cbest.fill = fill(C_LGREEN); cbest.font = font(color=C_GREEN, bold=True, size=10)
        cbest.border = border_thin(); cbest.alignment = align("center")
        cbest.number_format = num_fmt

        row += 1

    row += 2
    section_title(ws, row, 2, "WHAT-IF QUESTIONS", span=3, bg=C_NAVY)
    row += 1
    questions = [
        "What if we lose 20% of customers? → Revenue drops, fixed costs stay the same.",
        "What if raw material cost increases 15%? → Variable cost rises, margin shrinks.",
        "What if we raise prices 10%? → Revenue grows without adding customers.",
        "What if we hire 2 more staff? → Fixed costs rise by ~EGP 12,000/month.",
        "What if the Egyptian Pound depreciates? → Import costs rise; local sales less affected.",
    ]
    for q in questions:
        ws.merge_cells(f"B{row}:F{row}")
        c = ws.cell(row=row, column=2, value=q)
        c.fill = fill(C_YELLOW)
        c.font = Font(italic=True, color=C_DGRAY, size=10, name="Calibri")
        c.alignment = Alignment(wrap_text=True)
        c.border = border_thin()
        ws.row_dimensions[row].height = 20
        row += 1


# ═══════════════════════════════════════════════════════════════════════════════
# SHEET 10 – FUNDING STRATEGY
# ═══════════════════════════════════════════════════════════════════════════════

def build_funding(wb):
    ws = wb.create_sheet("Funding")
    ws.sheet_view.showGridLines = False
    sheet_title(ws, "FUNDING STRATEGY",
                "Step 9 of 9  |  Capital needs & funding sources")

    set_col_width(ws, 1, 4)
    set_col_width(ws, 2, 36)
    set_col_width(ws, 3, 20)
    set_col_width(ws, 4, 16)
    set_col_width(ws, 5, 32)

    # Total capital needed
    row = 4
    section_title(ws, row, 2, "TOTAL CAPITAL REQUIRED", span=2, bg=C_NAVY)
    items = [
        ("Startup Costs (one-time)",    "='Startup Costs'!C40"),
        ("3-Month Operating Buffer",    "='Monthly Ops'!C38*3"),
        ("TOTAL CAPITAL NEEDED (EGP)",  "=C5+C6"),
    ]
    for label, formula in items:
        row += 1
        bold = "TOTAL" in label
        data_cell(ws, row, 2, label, bg=C_LGRAY if not bold else C_NAVY,
                  fg=C_DGRAY if not bold else C_WHITE, bold=bold)
        c = ws.cell(row=row, column=3, value=formula)
        c.fill = fill(C_YELLOW if not bold else C_GOLD)
        c.font = Font(bold=True, color=C_NAVY, size=12 if bold else 11,
                      name="Calibri")
        c.border = border_thin(); c.alignment = align("center")
        c.number_format = '#,##0.00 "EGP"'

    # Funding sources table
    row += 2
    section_title(ws, row, 2, "FUNDING SOURCES", span=3, bg=C_NAVY)
    row += 1
    header_row(ws, row, ["", "Source", "Amount (EGP)", "% of Total", "Notes"], C_BLUE)
    row += 1

    sources = [
        ("Personal Savings",          0,  "Most flexible, no interest"),
        ("Family / Friends Loan",     0,  "Agree terms in writing"),
        ("Bank Loan (Egypt)",         0,  "Post Bank, CIB, NBE – 12–20% interest"),
        ("Venture Capital / Angel",   0,  "Seek startup ecosystems: Flat6Labs, A15"),
        ("Government Grant",          0,  "ITIDA, TIEC, ERRADA programs"),
        ("Crowdfunding",              0,  "Zoomaal, Kickstarter (Egypt)"),
        ("Revenue-based Financing",   0,  "Fintech options available"),
    ]

    sum_start = row
    for source, amt, note in sources:
        data_cell(ws, row, 2, source, bg=C_WHITE, fg=C_DGRAY)
        c3 = ws.cell(row=row, column=3, value=amt)
        c3.fill = fill(C_YELLOW); c3.border = border_thin()
        c3.alignment = align("center")
        c3.number_format = '#,##0.00 "EGP"'
        c3.font = font(color=C_DGRAY, size=10)

        c4 = ws.cell(row=row, column=4,
                     value=f"=IF($C$7=0,0,C{row}/$C$7)")
        c4.fill = fill(C_LGRAY); c4.border = border_thin()
        c4.alignment = align("center")
        c4.number_format = "0.00%"
        c4.font = font(color=C_DGRAY, size=10)

        data_cell(ws, row, 5, note, bg=C_WHITE, fg=C_DGRAY, wrap=True)
        row += 1

    # Total raised
    data_cell(ws, row, 2, "TOTAL RAISED (EGP)",
              bg=C_NAVY, fg=C_WHITE, bold=True)
    c = ws.cell(row=row, column=3,
                value=f"=SUM(C{sum_start}:C{row-1})")
    c.fill = fill(C_GOLD); c.border = border_medium()
    c.alignment = align("center")
    c.number_format = '#,##0.00 "EGP"'
    c.font = Font(bold=True, color=C_NAVY, size=13, name="Calibri")

    c4 = ws.cell(row=row, column=4, value=f"=IF($C$7=0,0,C{row}/$C$7)")
    c4.fill = fill(C_GOLD); c4.border = border_medium()
    c4.alignment = align("center")
    c4.number_format = "0.00%"
    c4.font = Font(bold=True, color=C_NAVY, size=13, name="Calibri")

    # Allocation
    row += 2
    section_title(ws, row, 2, "FUND ALLOCATION PLAN", span=3, bg=C_NAVY)
    row += 1
    header_row(ws, row, ["", "Use of Funds", "Amount (EGP)", "% Allocated", ""], C_BLUE)
    row += 1
    allocs = [
        ("Product Development", 0, ""),
        ("Marketing & Branding", 0, ""),
        ("Operations & Equipment", 0, ""),
        ("Working Capital", 0, ""),
        ("Legal & Compliance", 0, ""),
        ("Emergency Reserve", 0, ""),
    ]
    alloc_start = row
    for use, amt, note in allocs:
        data_cell(ws, row, 2, use, bg=C_WHITE, fg=C_DGRAY)
        c3 = ws.cell(row=row, column=3, value=amt)
        c3.fill = fill(C_YELLOW); c3.border = border_thin()
        c3.alignment = align("center")
        c3.number_format = '#,##0.00 "EGP"'
        c3.font = font(color=C_DGRAY, size=10)
        c4 = ws.cell(row=row, column=4,
                     value=f"=IF(C{alloc_start+6}=0,0,C{row}/C{alloc_start+6})")
        c4.fill = fill(C_LGRAY); c4.border = border_thin()
        c4.alignment = align("center"); c4.number_format = "0.00%"
        c4.font = font(color=C_DGRAY, size=10)
        row += 1

    data_cell(ws, row, 2, "TOTAL ALLOCATION", bg=C_NAVY, fg=C_WHITE, bold=True)
    c = ws.cell(row=row, column=3, value=f"=SUM(C{alloc_start}:C{row-1})")
    c.fill = fill(C_GOLD); c.border = border_medium()
    c.alignment = align("center")
    c.number_format = '#,##0.00 "EGP"'
    c.font = Font(bold=True, color=C_NAVY, size=13, name="Calibri")

    row += 2
    ws.merge_cells(f"B{row}:E{row}")
    nc = ws.cell(row=row, column=2,
                 value="💡 Egyptian tip: ITIDA & TIEC offer grants and soft loans "
                       "for tech startups. Flat6Labs accelerator accepts Arabic/English applications.")
    nc.fill = fill(C_YELLOW)
    nc.font = font(italic=True, color=C_ORANGE, size=9)
    nc.alignment = align(wrap=True)


# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

def main():
    wb = Workbook()

    build_dashboard(wb)
    build_startup(wb)
    build_monthly_ops(wb)
    build_revenue(wb)
    build_breakeven(wb)
    build_roi(wb)
    build_cashflow(wb)
    build_pnl(wb)
    build_sensitivity(wb)
    build_funding(wb)

    out = "Cypher_Egypt_Financial_Template_v5.xlsx"
    wb.save(out)
    print(f"Template saved: {out}")
    print("   Sheets: Dashboard | Startup Costs | Monthly Ops | Revenue | "
          "Break-even | ROI | Cash Flow | P&L | Sensitivity | Funding")


if __name__ == "__main__":
    main()
