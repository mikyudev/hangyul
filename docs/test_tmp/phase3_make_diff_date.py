import openpyxl
src = r"C:\Users\SSAFY\Desktop\F207-5\S14P31F207\docs\test_tmp\care-mixed-date.xlsx"
dst = r"C:\Users\SSAFY\Desktop\F207-5\S14P31F207\docs\test_tmp\care-different-date.xlsx"
wb = openpyxl.load_workbook(src)
for ws in wb.worksheets:
    ws.cell(10, 19).value = '5/6'
wb.save(dst)
