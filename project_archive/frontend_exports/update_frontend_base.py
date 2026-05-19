import sys

def update_api():
    path = r'd:\Study\UNI\semester 8\grad 2\cypher\cypher-frontend\src\api\index.js'
    with open(path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    new_lines = []
    i = 0
    while i < len(lines):
        line = lines[i]
        if 'export const reportsApi = {' in line:
            new_lines.append(line)
            i += 1
            while i < len(lines) and '};' not in lines[i]:
                new_lines.append(lines[i])
                i += 1
            new_lines.append('    delete: (id) => api.delete(`/reports/${id}`),\n')
            new_lines.append('};\n')
            i += 1
            continue
        new_lines.append(line)
        i += 1
    with open(path, 'w', encoding='utf-8') as f:
        f.writelines(new_lines)
    print("api/index.js updated.")

def update_app():
    path = r'd:\Study\UNI\semester 8\grad 2\cypher\cypher-frontend\src\App.jsx'
    with open(path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    new_lines = []
    i = 0
    while i < len(lines):
        line = lines[i]
        if '<Route path="reports/new" element={<SubmitReport />} />' in line:
            new_lines.append(line)
            new_lines.append('              <Route path="reports/edit/:id" element={<SubmitReport />} />\n')
            i += 1
            continue
        new_lines.append(line)
        i += 1
    with open(path, 'w', encoding='utf-8') as f:
        f.writelines(new_lines)
    print("App.jsx updated.")

update_api()
update_app()
