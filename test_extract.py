from io import BytesIO
from zipfile import ZipFile
from pypdf import PdfWriter
from extract_input import extract_document

for kind, name, xml in [
    ("docx", "word/document.xml", "<document><t>texto de teste</t></document>"),
    ("pptx", "ppt/slides/slide1.xml", "<slide><t>texto de teste</t></slide>"),
    ("xlsx", "xl/worksheets/sheet1.xml", "<sheet><v>42</v><t>texto de teste</t></sheet>")
]:
    stream = BytesIO()
    with ZipFile(stream, "w") as z:
        z.writestr(name, xml)
    assert "texto de teste" in extract_document(stream.getvalue(), kind)["text"]

writer = PdfWriter()
writer.add_blank_page(width=100, height=100)
stream = BytesIO()
writer.write(stream)
assert extract_document(stream.getvalue(), "pdf")["text"] == ""
print("Extração: DOCX, PPTX, XLSX e PDF sem texto aprovados")
