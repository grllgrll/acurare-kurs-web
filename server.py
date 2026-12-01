"""Start the local course site with: python3 server.py"""
from datetime import datetime, timezone
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlsplit
from zipfile import BadZipFile, ZipFile

from flask import Flask, Request, abort, jsonify, redirect, render_template_string, request
from werkzeug.exceptions import RequestEntityTooLarge

ROOT = Path(__file__).resolve().parent
STORAGE = ROOT / "basvurular"
FILE_LIMIT = 10 * 1024 * 1024
STUDY_FIELDS = {
    "tip": "Tıp",
    "dis_hekimligi": "Diş Hekimliği",
    "eczacilik": "Eczacılık",
    "biyoloji": "Biyoloji",
    "tibbi_biyoloji": "Tıbbi Biyoloji",
    "molekuler_biyoloji_ve_genetik": "Moleküler Biyoloji ve Genetik",
    "biyoteknoloji": "Biyoteknoloji",
    "genetik_ve_biyomuhendislik": "Genetik ve Biyomühendislik",
    "biyomedikal_muhendisligi": "Biyomedikal Mühendisliği",
    "tip_muhendisligi": "Tıp Mühendisliği",
    "bilgisayar_muhendisligi": "Bilgisayar Mühendisliği",
    "elektrik_elektronik_muhendisligi": "Elektrik-Elektronik Mühendisliği",
    "matematik_muhendisligi": "Matematik Mühendisliği",
}
TRAINING = {
    "yuksek_lisans": "Yüksek lisans",
    "doktora": "Doktora",
    "uzmanlik": "Tıpta uzmanlık",
}
DOCUMENTS = {"cv": ("Özgeçmiş", "cv"), "letter": ("Motivasyon mektubu", "motivasyon-mektubu")}


class UploadRequest(Request):
    max_form_parts = 12


app = Flask(__name__, static_folder=str(ROOT / "dist"), static_url_path="")
app.request_class = UploadRequest
app.config["MAX_CONTENT_LENGTH"] = 2 * FILE_LIMIT + 64 * 1024


@app.get("/")
def home():
    return app.send_static_file("index.html")


@app.before_request
def local_request():
    if urlsplit(request.host_url).hostname not in {"localhost", "127.0.0.1", "::1"}:
        abort(400)
    if any(part.startswith(".") for part in request.path.split("/")):
        abort(404)
    if request.method == "POST" and request.headers.get("Origin") not in (None, request.host_url.rstrip("/")):
        abort(403)


def form_value(key, limit):
    values = request.form.getlist(key)
    if len(values) != 1 or not 0 < len(values[0].strip()) <= limit:
        raise ValueError("Lütfen zorunlu alanların her birini doldurun.")
    return values[0].strip()


def read_document(key, label):
    parts = request.files.getlist(key)
    if len(parts) != 1 or not parts[0].filename:
        raise ValueError(f"{label} dosyanızı yükleyin.")
    extension = Path(parts[0].filename).suffix.lower()
    data = parts[0].read(FILE_LIMIT + 1)
    if not data or len(data) > FILE_LIMIT:
        raise ValueError(f"{label} dosyası boş olmamalı ve 10 MB sınırını aşmamalıdır.")
    if extension == ".pdf" and data.startswith(b"%PDF-") and b"%%EOF" in data[-2048:]:
        return extension, data
    if extension == ".docx" and data.startswith(b"PK\x03\x04"):
        try:
            with ZipFile(BytesIO(data)) as document:
                if {"word/document.xml", "[Content_Types].xml"} <= set(document.namelist()):
                    return extension, data
        except BadZipFile:
            pass
    raise ValueError(f"{label} için geçerli bir PDF veya DOCX dosyası yükleyin.")


def store_application(fields, documents):
    # Exact retries get the same receipt, even if the first response was lost.
    fingerprints = {name: sha256(data).hexdigest() for name, (_, data) in documents.items()}
    key = json.dumps([fields, fingerprints], ensure_ascii=False, sort_keys=True).encode()
    reference = "ACU-" + sha256(key).hexdigest()[:20].upper()
    STORAGE.mkdir(mode=0o700, parents=True, exist_ok=True)
    final = STORAGE / reference
    if final.is_dir():
        return reference
    temporary = Path(tempfile.mkdtemp(dir=STORAGE, prefix=".yukleme-"))
    try:
        files = {}
        for name, (extension, data) in documents.items():
            filename = DOCUMENTS[name][1] + extension
            (temporary / filename).write_bytes(data)
            files[name] = filename
        record = {**fields, "basvuru_no": reference, "kayit_zamani_utc": datetime.now(timezone.utc).isoformat(),
                  "belgeler": files}
        (temporary / "basvuru.json").write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
        try:
            temporary.rename(final)
        except OSError:
            if not final.is_dir():
                raise
    finally:
        if temporary.exists():
            shutil.rmtree(temporary)
    return reference


MESSAGE_PAGE = """<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>{{ title }} | ACURARE</title>
<link rel="stylesheet" href="/style.css"></head><body><main class="shell section">
<img src="/assets/acurare-logo.png" width="184" alt="ACURARE"><div class="section">
<h1>{{ title }}</h1><p class="receipt">{{ message }}</p>
<a class="side-link" href="/bursiyer.html">Bursiyer başvuru sayfası</a> ·
<a class="side-link" href="/">Kurs ana sayfası</a></div></main></body></html>"""


def error_reply(message, status):
    if request.accept_mimetypes.best == "application/json":
        return jsonify(error=message), status
    return render_template_string(MESSAGE_PAGE, title="Başvuru kaydedilemedi", message=message), status


@app.errorhandler(RequestEntityTooLarge)
def too_large(_error):
    return error_reply("Her belge için en fazla 10 MB boyutunda bir dosya yükleyin.", 413)


@app.post("/api/bursiyer")
def apply():
    if request.mimetype != "multipart/form-data":
        return error_reply("Başvuru formunu her iki belgeyle birlikte gönderin.", 415)
    try:
        name = form_value("full_name", 160)
        email = form_value("email", 254)
        study_field = form_value("study_field", 40)
        training = form_value("training", 40)
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise ValueError("Geçerli bir e-posta adresi girin.")
        if study_field not in STUDY_FIELDS or training not in TRAINING:
            raise ValueError("Devam eden eğitiminizin alanını ve düzeyini seçin.")
        fields = {"ad_soyad": name, "eposta": email, "egitim_alani": STUDY_FIELDS[study_field],
                  "devam_eden_egitim": TRAINING[training]}
        documents = {key: read_document(key, label) for key, (label, _) in DOCUMENTS.items()}
        reference = store_application(fields, documents)
    except ValueError as exc:
        return error_reply(str(exc), 422)
    except OSError:
        return error_reply("Belgeler kaydedilemedi. Lütfen tekrar deneyin.", 503)
    if request.accept_mimetypes.best == "application/json":
        return jsonify(reference=reference), 201
    return redirect("/bursiyer/sonuc/" + reference, code=303)


@app.get("/bursiyer/sonuc/<reference>")
def receipt(reference):
    if not re.fullmatch(r"ACU-[0-9A-F]{20}", reference) or not (STORAGE / reference).is_dir():
        abort(404)
    return render_template_string(MESSAGE_PAGE, title="Başvurunuz alındı",
                                  message="Her iki belgeniz kaydedildi. Başvuru numaranız: " + reference)


@app.after_request
def prevent_receipt_caching(response):
    if request.path.startswith(("/api/", "/bursiyer/sonuc/")):
        response.headers["Cache-Control"] = "no-store"
    return response


if __name__ == "__main__":
    os.umask(0o077)
    app.run(host="127.0.0.1", port=8764, debug=False, use_reloader=False)
