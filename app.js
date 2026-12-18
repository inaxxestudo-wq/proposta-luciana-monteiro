(() => {
  'use strict';

  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Quebra um texto em palavras (ou letras) para animar cada pedaço */
  const quebrar = (el, porLetra) => {
    const texto = el.textContent.trim();
    el.setAttribute('aria-label', texto);
    el.textContent = '';
    const palavras = texto.split(/\s+/);
    let n = 0;
    palavras.forEach((t, i) => {
      const fora = document.createElement('span');
      fora.className = 'palavra';
      fora.setAttribute('aria-hidden', 'true');
      fora.style.setProperty('--i', i);
      if (porLetra) {
        /* letras dentro da palavra: a linha só quebra entre palavras */
        [...t].forEach(l => {
          const letra = document.createElement('span');
          letra.className = 'letra';
          letra.style.setProperty('--i', n++);
          letra.textContent = l;
          fora.appendChild(letra);
        });
      } else {
        const dentro = document.createElement('span');
        dentro.style.setProperty('--i', i);
        dentro.textContent = t;
        fora.appendChild(dentro);
      }
      el.appendChild(fora);
      if (i < palavras.length - 1) el.appendChild(document.createTextNode(' '));
    });
  };

  /* Abertura: entra uma vez ao carregar */
  const abertura = document.querySelector('.abertura');
  const titulo = document.getElementById('titulo');
  if (titulo) quebrar(titulo, false);
  if (abertura && !calmo) {
    abertura.classList.add('entrando');
    setTimeout(() => {
      abertura.classList.add('entrou');
      abertura.classList.remove('entrando');
    }, 40);
  }

  /* Frase da faixa e nome do rodapé */
  const frase = document.querySelector('.acende');
  if (frase) quebrar(frase, false);
  const nomeRodape = document.querySelector('.rodape__marca');
  if (nomeRodape) quebrar(nomeRodape, true);

  /* Entradas suaves: cada bloco aparece uma vez ao chegar na tela */
  const aoVer = [...document.querySelectorAll('[data-revelar], .salao__foto, .rodape__marca')];
  const acender = (el) => { el.classList.add('visto'); if (el.classList.contains('salao__texto') && frase) frase.classList.add('acesa'); };
  if ('IntersectionObserver' in window && !calmo) {
    const olho = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { acender(e.target); olho.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    aoVer.forEach((el) => olho.observe(el));
    /* Rede de segurança: o que já passou pela tela aparece mesmo numa rolagem muito rápida */
    let checagem = 0;
    const conferirPassados = () => {
      checagem = 0;
      aoVer.forEach((el) => { if (!el.classList.contains('visto') && el.getBoundingClientRect().top < window.innerHeight) { acender(el); olho.unobserve(el); } });
    };
    window.addEventListener('scroll', () => { if (!checagem) checagem = setTimeout(conferirPassados, 150); }, { passive: true });
    window.addEventListener('load', conferirPassados);
  } else {
    aoVer.forEach(acender);
  }

  /* Serviços: foto que acompanha o mouse */
  const linhas = [...document.querySelectorAll('.lista-servicos li[data-foto]')];
  if (linhas.length && window.matchMedia('(hover: hover) and (min-width: 60.01rem)').matches && !calmo) {
    const quadro = document.createElement('figure');
    quadro.className = 'previa-servico';
    quadro.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.alt = '';
    img.src = linhas[0].dataset.foto;
    quadro.appendChild(img);
    document.body.appendChild(quadro);
    linhas.forEach((li) => {
      const pre = new Image(); pre.src = li.dataset.foto;
      li.addEventListener('mouseenter', () => { img.src = li.dataset.foto; quadro.classList.add('visivel'); });
      li.addEventListener('mouseleave', () => quadro.classList.remove('visivel'));
      li.addEventListener('mousemove', (ev) => {
        quadro.style.setProperty('--x', `${ev.clientX + 28}px`);
        quadro.style.setProperty('--y', `${ev.clientY - 140}px`);
      });
    });
  }

  /* Barra do topo: recolhe ao descer, volta ao subir */
  const topo = document.getElementById('topo');
  let ultimo = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const descendo = y > ultimo && y > 240;
    topo.classList.toggle('recolhida', descendo && !topo.contains(document.activeElement));
    ultimo = y;
  }, { passive: true });
  topo.addEventListener('focusin', () => topo.classList.remove('recolhida'));

  /* Cartela de tons */
  const botoes = [...document.querySelectorAll('.cartela button')];
  const fotos = [...document.querySelectorAll('.tons__fotos figure')];
  const botaoReferencia = document.querySelector('[data-referencia]');
  let tomAtual = botoes[0] ? botoes[0].textContent.trim() : '';
  let escolhaManualAte = 0;

  const marcar = (id) => {
    botoes.forEach((b) => {
      const ativo = b.dataset.tom === id;
      b.setAttribute('aria-current', ativo ? 'true' : 'false');
      if (ativo) tomAtual = b.textContent.trim();
    });
    fotos.forEach((f) => f.classList.toggle('atual', f.id === id));
    document.querySelectorAll('.aura span').forEach((a) => a.classList.toggle('ativa', a.dataset.aura === id));
  };

  botoes.forEach((b) => b.addEventListener('click', () => {
    escolhaManualAte = Date.now() + 1200;
    marcar(b.dataset.tom);
    const alvo = document.getElementById(b.dataset.tom);
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (alvo) alvo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'center' });
  }));

  /* O tom marcado é o da foto mais perto do meio da tela */
  let pedido = 0;
  const conferir = () => {
    pedido = 0;
    if (Date.now() < escolhaManualAte || !fotos.length) return;
    const meio = window.innerHeight / 2;
    let melhor = null;
    let menor = Infinity;
    fotos.forEach((f) => {
      const r = f.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - meio);
      if (d < menor) { menor = d; melhor = f; }
    });
    if (melhor) marcar(melhor.id);
  };
  window.addEventListener('scroll', () => { if (!pedido) pedido = setTimeout(conferir, 60); }, { passive: true });
  window.addEventListener('resize', conferir);
  marcar(botoes[0] && botoes[0].dataset.tom);

  /* Agendamento pelo WhatsApp */
  const form = document.getElementById('form-agenda');
  if (!form) return;
  const numero = form.dataset.whatsapp;
  const nome = form.querySelector('#nome');
  const dia = form.querySelector('#dia');
  const periodo = form.querySelector('#periodo');
  const erro = document.getElementById('erro-nome');
  const previa = document.getElementById('previa');
  let referencia = '';

  const ajustarManha = () => {
    const manha = periodo.querySelector('option[value="manhã"]');
    manha.textContent = dia.value === 'Sábado' ? 'Manhã (a partir das 8h)' : 'Manhã (a partir das 9h)';
  };

  const mensagem = () => {
    const servico = form.querySelector('input[name="servico"]:checked').value;
    const quem = nome.value.trim() || '(seu nome)';
    let texto = `Olá! Quero agendar!! Meu nome é ${quem}. Quero fazer: ${servico.toLowerCase()}. Melhor dia: ${dia.value.toLowerCase()}, de ${periodo.value}.`;
    if (referencia) texto += ` Vi no site o tom "${referencia}" e queria algo parecido.`;
    return texto;
  };

  const balao = document.querySelector('.balao');
  let espera = 0;
  const atualizar = () => {
    ajustarManha();
    if (calmo || !balao) { previa.textContent = mensagem(); return; }
    balao.classList.add('escrevendo');
    clearTimeout(espera);
    espera = setTimeout(() => { previa.textContent = mensagem(); balao.classList.remove('escrevendo'); }, 450);
  };

  form.addEventListener('input', atualizar);
  form.addEventListener('change', atualizar);

  document.querySelectorAll('[data-servico]').forEach((a) => a.addEventListener('click', () => {
    const opcao = form.querySelector(`input[name="servico"][value="${a.dataset.servico}"]`);
    if (opcao) opcao.checked = true;
    atualizar();
  }));

  if (botaoReferencia) botaoReferencia.addEventListener('click', () => {
    referencia = tomAtual;
    const loiro = form.querySelector('input[value="Loiro e mechas"]');
    if (loiro && /loiro|mechas/i.test(tomAtual)) loiro.checked = true;
    atualizar();
  });

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!nome.value.trim()) {
      erro.hidden = false;
      nome.setAttribute('aria-invalid', 'true');
      nome.setAttribute('aria-describedby', 'erro-nome');
      nome.focus();
      return;
    }
    erro.hidden = true;
    nome.removeAttribute('aria-invalid');
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem())}`, '_blank', 'noopener');
  });

  atualizar();
})();
