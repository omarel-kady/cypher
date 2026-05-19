import fitz

html = "<html><body><h1>Hello World</h1><p>This is a test PDF from PyMuPDF insert_htmlbox.</p></body></html>"
doc = fitz.open()
page = doc.new_page()
page.insert_htmlbox(page.rect, html)
doc.save("test_pymupdf.pdf")
doc.close()
print("Success")
