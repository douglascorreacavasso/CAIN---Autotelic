from io import BytesIO
from zipfile import ZipFile
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject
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
writer = PdfWriter()
page = writer.add_blank_page(width=200, height=200)
font = DictionaryObject({NameObject("/Type"): NameObject("/Font"), NameObject("/Subtype"): NameObject("/Type1"), NameObject("/BaseFont"): NameObject("/Helvetica")})
page[NameObject("/Resources")] = DictionaryObject({NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})})
content = DecodedStreamObject()
content.set_data(b"BT /F1 12 Tf 20 100 Td (CAIN PDF real) Tj ET")
page[NameObject("/Contents")] = writer._add_object(content)
stream = BytesIO()
writer.write(stream)
assert "CAIN PDF real" in extract_document(stream.getvalue(), "pdf")["text"]
print("Extração: DOCX, PPTX, XLSX, PDF textual e PDF sem texto aprovados")
