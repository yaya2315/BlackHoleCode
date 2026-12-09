/* Textos que escribe el JavaScript, en cada idioma del sitio (el HTML trae los suyos).
   El idioma sale del atributo lang de la página: "es-SV" o "en". */
(function () {
  'use strict';
  var bhc = window.BHC = window.BHC || {};
  var lang = /^en/i.test(document.documentElement.lang) ? 'en' : 'es';

  var D = {
    es: {
      'orbit.none': 'Aún no marcas funciones.',
      'orbit.one': '1 función en órbita.',
      'orbit.many': '{n} funciones en órbita.',
      'sum.tipo': 'Sin elegir',
      'sum.funciones': 'Ninguna todavía',
      'sum.negocio': 'Sin nombre',
      'sum.plazo': 'Sin definir',
      'err.tipo': 'Elige una opción para continuar. Si no estás seguro, marca “No estoy seguro”.',
      'err.negocio': 'Escribe el nombre de tu negocio o proyecto.',
      'err.nombre': 'Escribe tu nombre.',
      'err.contacto': 'Deja un WhatsApp o un correo para responderte.',
      'err.tel': 'El número está incompleto. Debe tener al menos 8 dígitos.',
      'err.mail': 'Revisa el correo. Debe verse como nombre@dominio.com.',
      'msg.hola': 'Hola, Black Hole Code. Quiero cotizar una página web.',
      'msg.proyecto': 'Proyecto: ',
      'msg.funciones': 'Funciones: ',
      'msg.negocio': 'Negocio: ',
      'msg.web': 'Web o red actual: ',
      'msg.plazo': 'Plazo: ',
      'msg.ref': 'Referencia: ',
      'msg.detalles': 'Detalles: ',
      'msg.nombre': 'Nombre: ',
      'msg.wa': 'WhatsApp: ',
      'msg.correo': 'Correo: ',
      'mail.subject': 'Cotización: ',
      'mail.owner': 'Nueva cotización: ',
      'mail.sending': 'Enviando…',
      'mail.failTitle': 'El correo no se pudo enviar',
      'mail.failText': 'Tu pedido sigue guardado. Ábrelo en tu aplicación de correo o cópialo y mándalo por WhatsApp.',
      'mail.failLink': 'Abrir mi correo',
      'mail.okTitle': 'Recibimos tu pedido',
      'mail.okText': 'Te responderemos por {via} con una propuesta.',
      'via.wa': 'WhatsApp',
      'via.mail': 'correo',
      'wa.title': 'Falta un toque: envía el mensaje en WhatsApp',
      'wa.text': 'Preparamos tu pedido en WhatsApp. Presiona enviar allí para que nos llegue. Si no se abrió, usa el botón.',
      'wa.link': 'Abrir WhatsApp',
      'copy.ok': 'Pedido copiado.',
      'copy.fail': 'No se pudo copiar. Escríbenos a {email}.',
      'reset.confirm': 'Sí, borrar este pedido',
      'orbit.status': '{n} trabajos en órbita. Elige uno para ver cómo se hizo.',
      'orbit.front': 'Al frente: {name}',
      'motion.resume': 'Reanudar movimiento',
      'motion.pause': 'Pausar movimiento',
      'share.copied': 'Enlace copiado',
      'pet.pinned': 'Aquí me quedo. Tócame dos veces y vuelvo a acompañarte.'
    },
    en: {
      'orbit.none': 'No features selected yet.',
      'orbit.one': '1 feature in orbit.',
      'orbit.many': '{n} features in orbit.',
      'sum.tipo': 'Not chosen',
      'sum.funciones': 'None yet',
      'sum.negocio': 'No name',
      'sum.plazo': 'Not set',
      'err.tipo': 'Choose an option to continue. If you are not sure, pick “Not sure yet”.',
      'err.negocio': 'Enter the name of your business or project.',
      'err.nombre': 'Enter your name.',
      'err.contacto': 'Leave a WhatsApp number or an email so we can reply.',
      'err.tel': 'The number looks incomplete. It needs at least 8 digits.',
      'err.mail': 'Check the email. It should look like name@domain.com.',
      'msg.hola': 'Hi, Black Hole Code. I would like a quote for a website.',
      'msg.proyecto': 'Project: ',
      'msg.funciones': 'Features: ',
      'msg.negocio': 'Business: ',
      'msg.web': 'Current website or social: ',
      'msg.plazo': 'Timeline: ',
      'msg.ref': 'Reference: ',
      'msg.detalles': 'Details: ',
      'msg.nombre': 'Name: ',
      'msg.wa': 'WhatsApp: ',
      'msg.correo': 'Email: ',
      'mail.subject': 'Quote request: ',
      'mail.owner': 'New quote request (EN): ',
      'mail.sending': 'Sending…',
      'mail.failTitle': 'The email could not be sent',
      'mail.failText': 'Your request is still saved. Open it in your email app, or copy it and send it on WhatsApp.',
      'mail.failLink': 'Open my email',
      'mail.okTitle': 'We got your request',
      'mail.okText': 'We will reply by {via} with a proposal.',
      'via.wa': 'WhatsApp',
      'via.mail': 'email',
      'wa.title': 'One more tap: send the message on WhatsApp',
      'wa.text': 'We prepared your request on WhatsApp. Press send there so it reaches us. If it did not open, use the button.',
      'wa.link': 'Open WhatsApp',
      'copy.ok': 'Request copied.',
      'copy.fail': 'Could not copy. Write to us at {email}.',
      'reset.confirm': 'Yes, delete this request',
      'orbit.status': '{n} projects in orbit. Choose one to see how it was made.',
      'orbit.front': 'In front: {name}',
      'motion.resume': 'Resume motion',
      'motion.pause': 'Pause motion',
      'share.copied': 'Link copied',
      'pet.pinned': 'I will stay right here. Tap me twice and I will come along again.'
    }
  };

  bhc.lang = lang;
  bhc.t = function (key, vars) {
    var s = D[lang][key];
    if (s == null) s = D.es[key];
    if (s == null) return key;
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; }) : s;
  };
})();
