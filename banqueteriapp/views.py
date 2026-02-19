from django.conf import settings
from django.contrib import messages
from django.utils.html import strip_tags
from django.http import HttpResponseRedirect
from django.shortcuts import render
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.contrib.staticfiles import finders
from email.mime.image import MIMEImage
from .models import Quote
from .forms import QuoteForm
from .catalogo_data import CATALOGO
import secrets

def attach_inline_logo(email_message, cid="logo"):
    """
    Adjunta el logo como imagen inline (CID) compatible con Django 5.x
    """
    logo_static_path = "img/galeria/logo.png"
    logo_file_path = finders.find(logo_static_path)

    if not logo_file_path:
        print(f"[MAIL WARNING] Logo no encontrado: {logo_static_path}", flush=True)
        return

    with open(logo_file_path, "rb") as f:
        img = MIMEImage(f.read())

    img.add_header("Content-ID", f"<{cid}>")
    img.add_header("Content-Disposition", "inline", filename="logo.png")

    email_message.attach(img)



# Lista centralizada para que NUNCA se pierda la galería
GALLERY_IMAGES = [
    "img/galeria/g01.jpg",
    "img/galeria/g02.jpg",
    "img/galeria/g03.jpg",
    "img/galeria/g04.jpg",
    "img/galeria/g05.jpg",
    "img/galeria/g06.jpg",
    "img/galeria/g07.jpg",
    "img/galeria/g08.jpg",
    "img/galeria/g09.jpg",
    "img/galeria/g10.jpg",
    "img/galeria/g11.jpg",
    "img/galeria/g12.jpg",
    "img/galeria/g13.jpg",
    "img/galeria/g14.jpg",
    "img/galeria/g15.jpg",
    "img/galeria/g16.jpg",
    "img/galeria/g17.jpg",
    "img/galeria/g18.jpg",
    "img/galeria/g19.jpg",
    "img/galeria/g20.jpg",
    "img/galeria/g21.jpg",
    "img/galeria/g22.jpg",
    "img/galeria/g23.jpg",
    "img/galeria/g24.jpg",
    "img/galeria/g25.jpg",
    "img/galeria/g26.jpg",
    "img/galeria/g27.jpg",
    "img/galeria/g28.jpg",
]


def home(request):
    """
    Home + Formulario de contacto en la misma vista.
    - Guarda cotización en DB
    - Envía 2 correos (interno + confirmación cliente)
    - Anti doble envío por token (idempotencia)
    - Mensajes (success/error) + redirect al ancla #contacto.
    - Mantiene SIEMPRE gallery_images y catalogo en el context.
    """

    from django.http import JsonResponse

    def _is_ajax(request):
        return request.headers.get("x-requested-with") == "XMLHttpRequest"

    def _new_token():
        token = secrets.token_urlsafe(16)
        request.session["quote_form_token"] = token
        return token

    if request.method == "POST":
        # ✅ CAPA 2: validar token
        posted_token = (request.POST.get("form_token") or "").strip()
        session_token = request.session.get("quote_form_token")

        if (not session_token) or (posted_token != session_token):
            messages.warning(request, "Tu solicitud ya fue enviada (o el formulario expiró).")
            return HttpResponseRedirect(f"{request.path}#contacto")

        # Consumimos el token inmediatamente (si hacen doble click, el 2do POST cae aquí)
        request.session.pop("quote_form_token", None)

        form = QuoteForm(request.POST)

        if form.is_valid():
            cd = form.cleaned_data
            event_type = cd.get("event_type", "")

            # ✅ Guardar en DB (registro real)
            quote = Quote.objects.create(
                name=cd.get("name", ""),
                email=cd.get("email", ""),
                phone=cd.get("phone", ""),
                event_type=event_type or "",
                date=cd.get("date"),
                guests=cd.get("guests") or None,
                message=cd.get("message", ""),
            )

            subject = f"[La Dolce Mammina] Nueva cotización #{quote.id} - {event_type}".strip()

            from_email = getattr(settings, "DEFAULT_FROM_EMAIL", None)
            to_email = getattr(settings, "CONTACT_TO_EMAIL", None)

            try:
                # 1️⃣ Correo INTERNO
                internal_ctx = {"subject": subject, "cd": cd}
                internal_html = render_to_string("emails/internal_quote.html", internal_ctx)
                internal_text = strip_tags(internal_html)

                msg_internal = EmailMultiAlternatives(
                    subject=subject,
                    body=internal_text,
                    from_email=from_email,
                    to=[to_email] if to_email else [],
                    reply_to=[cd.get("email")] if cd.get("email") else None,
                )
                msg_internal.attach_alternative(internal_html, "text/html")
                attach_inline_logo(msg_internal, cid="logo")
                msg_internal.send(fail_silently=False)

                # 2️⃣ Correo CLIENTE
                client_subject = "Recibimos tu solicitud | La Dolce Mammina"
                client_ctx = {"cd": cd, "client_name": cd.get("name", "")}
                client_html = render_to_string("emails/client_confirmation.html", client_ctx)
                client_text = strip_tags(client_html)

                msg_client = EmailMultiAlternatives(
                    subject=client_subject,
                    body=client_text,
                    from_email=from_email,
                    to=[cd.get("email")] if cd.get("email") else [],
                    reply_to=[to_email] if to_email else None,
                )
                msg_client.attach_alternative(client_html, "text/html")
                attach_inline_logo(msg_client, cid="logo")
                msg_client.send(fail_silently=False)

                ok_msg = "¡Gracias! Recibimos tu solicitud. Te contactaremos pronto."

                # ✅ AJAX: respondemos JSON (NO redirect)
                if _is_ajax(request):
                    return JsonResponse({
                        "ok": True,
                        "message": ok_msg,
                        "quote_id": quote.id,
                    }, status=200)

                # ✅ Normal: messages + redirect
                messages.success(request, ok_msg)
                return HttpResponseRedirect(f"{request.path}#contacto")

            except Exception as e:
                print(f"[MAIL ERROR] {e}", flush=True)
                err_msg = "No pudimos enviar tu solicitud. Intenta nuevamente en unos minutos."

                # ✅ AJAX error
                if _is_ajax(request):
                    return JsonResponse({
                        "ok": False,
                        "message": err_msg,
                    }, status=500)

                messages.error(request, err_msg)
                return HttpResponseRedirect(f"{request.path}#contacto")

        # ❌ Form inválido
        invalid_msg = "Revisa los campos marcados e intenta nuevamente."

        if _is_ajax(request):
            # form.errors es un ErrorDict -> lo pasamos a dict de listas
            errors = {k: [str(x) for x in v] for k, v in form.errors.items()}
            return JsonResponse({
                "ok": False,
                "message": invalid_msg,
                "errors": errors,
            }, status=400)

        # Normal: render con errores
        messages.error(request, invalid_msg)
        token = _new_token()
        context = {
            "form": form,
            "gallery_images": GALLERY_IMAGES,
            "catalogo": CATALOGO,
            "form_token": token,
        }
        return render(request, "home.html", context)

    # GET normal
    form = QuoteForm()
    token = _new_token()
    context = {
        "form": form,
        "gallery_images": GALLERY_IMAGES,
        "catalogo": CATALOGO,
        "form_token": token,
    }
    return render(request, "home.html", context)
