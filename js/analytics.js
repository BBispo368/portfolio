// Google Analytics: conta as visitas e os cliques nos contatos.
// Só funciona no site publicado, para os testes no computador não entrarem nos números.
(function () {
  const ID = "G-519Z8S4NFK";
  if (!["bbispotech.com.br", "bbispotech.web.app"].includes(location.hostname)) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", ID);
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.appendChild(s);

  // Evento "contato", com o canal clicado: whatsapp ou email
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const canal = a.href.startsWith("https://wa.me/") ? "whatsapp" : a.href.startsWith("mailto:") ? "email" : "";
    if (canal) gtag("event", "contato", { canal });
  });
})();
