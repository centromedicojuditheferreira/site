/* Lev Soul · fluxo de contratação (A0 → A4), usado por /assinar/ (porta site) e /c/ (porta assistida) */
(function () {
  var $ = LEV.$, qsa = LEV.qsa;
  var F = { modo: document.body.getAttribute('data-modo') || 'site', token: null, dados: null, familia: [], cfg: null, poll: null, reenvio: null, codigoPedido: false };

  function setProgresso(n) {
    qsa('.p-item').forEach(function (it, i) { it.classList.remove('atual', 'feito'); if (i + 1 < n || n === 4) it.classList.add('feito'); if (i + 1 === n) it.classList.add('atual'); });
    $('progresso').style.display = n ? 'flex' : 'none';
  }
  function tela(id, prog) { LEV.irPara(id); if (prog !== undefined) setProgresso(prog); }
  function falhou(e, idErro) { var er = LEV.erro(e); LEV.mostrarErro(idErro, er.message); LEV.toast(er.message); console.warn(er); }

  async function init() {
    F.cfg = await LEV.config();
    LEV.montarFlutuante('Oi! Estou ativando o Lev Soul pelo site e preciso de uma ajuda 🤍');
    LEV.preencherValores();
    var p = new URLSearchParams(location.search);
    F.token = p.get('t');
    if (F.token) { await abrir(); return; }
    if (F.modo === 'convite') { tela('t-inexistente', 0); return; }
    LEV.evento('a0_abriu', '/assinar');
    tela('t-a0', 0);
  }

  async function abrir() {
    try {
      var d = await LEV.rpc('ls_site_convite_abrir', { p_token: F.token, p_sessao: LEV.sessao(), p_aparelho: LEV.aparelho() });
      F.dados = d;
      if (d.situacao === 'inexistente') { tela('t-inexistente', 0); return; }
      if (d.situacao === 'vencido' || d.situacao === 'cancelado') { tela('t-vencido', 0); return; }
      if (d.assinatura && d.assinatura.id) {
        if (d.assinatura.situacao === 'aguardando_pagamento') { montarA3(d.cobranca, d.assinatura.meio); return; }
        montarA4(); return;
      }
      montarA1(d);
    } catch (e) { tela('t-inexistente', 0); console.warn(e); }
  }

  /* ───── A0 (só porta site) ───── */
  function validarA0() {
    LEV.esconderErro('a0erro');
    var nome = $('a0nome').value.trim(), whats = $('a0whats').value, cpf = $('a0cpf').value;
    if (nome.split(' ').filter(Boolean).length < 2) return LEV.mostrarErro('a0erro', 'Escreve o nome completo, com calma — nome e sobrenome.');
    if (!LEV.whatsValido(whats)) return LEV.mostrarErro('a0erro', 'Confere o WhatsApp com DDD. É por ele que o código chega.');
    if (LEV.soDigitos(cpf) && !LEV.cpfValido(cpf)) return LEV.mostrarErro('a0erro', 'O CPF não conferiu. Dá uma olhada nos números?');
    var b = $('btnA0'); b.disabled = true;
    LEV.rpc('ls_site_iniciar', { p_nome: nome, p_whatsapp: LEV.soDigitos(whats), p_cpf: LEV.soDigitos(cpf) || null, p_familia: F.familia, p_ref: LEV.ref(), p_sessao: LEV.sessao(), p_aparelho: LEV.aparelho() })
      .then(function (r) {
        F.token = r.token;
        try { history.replaceState(null, '', location.pathname + '?t=' + r.token); } catch (e) { }
        return abrir();
      })
      .catch(function (e) { falhou(e, 'a0erro'); })
      .finally(function () { b.disabled = false; });
  }

  /* ───── A1 ───── */
  function montarA1(d) {
    $('a1titulo').textContent = 'Que bom ter você aqui, ' + (d.primeiro_nome || '') + '.';
    $('vNome').textContent = d.nome;
    $('vCpf').value = d.cpf ? LEV.mCpf(d.cpf) : '';
    F.familia = Array.isArray(d.familia) ? d.familia : [];
    desenharFamilia();
    $('contratoCorpo').innerHTML = LEV_CONTRATO.html(F.cfg);
    $('txtAceite').innerHTML = 'Li e concordo com o Termo de Adesão (versão ' + LEV_CONTRATO.versaoHumana(F.cfg) + ')';
    $('chkAceite').checked = false; $('btnAceitar').disabled = true;
    tela('t-a1', 1);
    setTimeout(function () { if (!d.cpf) $('vCpf').focus(); }, 400);
  }
  function desenharFamilia() {
    var alvo = $('listaFamilia'); alvo.innerHTML = '';
    if (!F.familia.length) { alvo.innerHTML = '<span class="dica">Só você por enquanto — dá pra incluir a família agora ou depois.</span>'; return; }
    F.familia.forEach(function (m, i) {
      var el = document.createElement('span'); el.className = 'membro';
      el.innerHTML = m.nome + ' <span class="par">· ' + (m.parentesco || 'família') + '</span><button type="button" aria-label="remover" data-i="' + i + '">×</button>';
      el.querySelector('button').onclick = function () { F.familia.splice(i, 1); desenharFamilia(); };
      alvo.appendChild(el);
    });
  }
  function toggleMembro() { $('formMembro').classList.toggle('aberto'); $('fmNome').focus(); }
  function addMembro() {
    var n = $('fmNome').value.trim(); var nasc = $('fmNasc').value;
    if (n.length < 2) return LEV.toast('Escreve o nome de quem entra na casa.');
    F.familia.push({ nome: n, parentesco: $('fmPar').value, nascimento: nasc || null });
    $('fmNome').value = ''; $('fmNasc').value = ''; $('formMembro').classList.remove('aberto'); desenharFamilia();
  }
  async function validarA1() {
    LEV.esconderErro('a1erro');
    var cpf = LEV.soDigitos($('vCpf').value);
    if (!LEV.cpfValido(cpf)) { LEV.mostrarErro('a1erro', 'Confirma seu CPF ali em cima — precisa dos 11 dígitos, e eles precisam conferir.'); $('vCpf').focus(); return; }
    F.cpf = cpf;
    var b = $('btnAceitar'); b.disabled = true;
    try {
      await pedirCodigo();
      tela('t-a2', 2);
      setTimeout(function () { var c = qsa('#otp input'); c.forEach(function (x) { x.value = ''; x.classList.remove('cheia'); }); c[0].focus(); }, 380);
    } catch (e) { falhou(e, 'a1erro'); }
    finally { b.disabled = false; }
  }

  /* ───── A2 · código ───── */
  async function pedirCodigo() {
    var r = await LEV.rpc('ls_site_codigo_enviar', { p_token: F.token, p_finalidade: 'aceite', p_aparelho: LEV.aparelho() });
    $('a2sub').innerHTML = 'Número terminado em <strong>' + (r.whatsapp_mascarado || F.dados.whatsapp_mascarado) + '</strong>';
    contagem(r.ok ? (r.reenvio_seg || 60) : (r.segundos || 60));
    LEV.esconderErro('a2erro');
    return r;
  }
  function contagem(seg) {
    var link = $('reenviar'); clearInterval(F.reenvio); var faltam = seg;
    link.disabled = true; link.style.opacity = .5; link.textContent = 'Reenviar código em ' + faltam + ' s';
    F.reenvio = setInterval(function () { faltam--; if (faltam <= 0) { clearInterval(F.reenvio); link.disabled = false; link.style.opacity = 1; link.textContent = 'Não chegou? Reenviar código'; return; } link.textContent = 'Reenviar código em ' + faltam + ' s'; }, 1000);
  }
  function ligarOtp() {
    var caixas = qsa('#otp input');
    caixas.forEach(function (c, i) {
      c.addEventListener('input', function () {
        var v = LEV.soDigitos(c.value);
        if (v.length > 1) { v.split('').slice(0, caixas.length - i).forEach(function (d, k) { caixas[i + k].value = d; caixas[i + k].classList.add('cheia'); }); var prox = Math.min(i + v.length, caixas.length - 1); caixas[prox].focus(); }
        else { c.value = v; c.classList.toggle('cheia', !!v); if (v && i < caixas.length - 1) caixas[i + 1].focus(); }
        if (caixas.every(function (x) { return x.value; })) conferirCodigo();
      });
      c.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !c.value && i > 0) caixas[i - 1].focus(); });
      c.addEventListener('paste', function (e) { var t = (e.clipboardData || window.clipboardData).getData('text'); var d = LEV.soDigitos(t).slice(0, caixas.length); if (d.length === caixas.length) { e.preventDefault(); caixas.forEach(function (x, k) { x.value = d[k]; x.classList.add('cheia'); }); conferirCodigo(); } });
    });
  }
  async function conferirCodigo() {
    if (F.codigoPedido) return; F.codigoPedido = true;
    var codigo = qsa('#otp input').map(function (x) { return x.value; }).join('');
    try {
      var hash = await LEV_CONTRATO.hash(F.cfg);
      var r = await LEV.rpc('ls_site_aceitar', { p_token: F.token, p_codigo: codigo, p_cpf: F.cpf, p_familia: F.familia, p_contrato_hash: hash, p_optin_relacionamento: !!$('chkOptin').checked, p_aparelho: LEV.aparelho(), p_sessao: LEV.sessao() });
      if (r.ok) { LEV.esconderErro('a2erro'); F.dados.assinatura = { id: r.assinatura_id, situacao: 'aguardando_pagamento' }; montarA3({ id: r.cobranca_id, valor: r.valor, situacao: 'aberta' }, null); return; }
      var msg = r.motivo === 'vencido' ? 'Esse código venceu. Pede um novo ali embaixo que a gente manda outro, fresquinho.'
        : r.motivo === 'bloqueado' ? 'Foram muitas tentativas. Pede um código novo ali embaixo.'
        : 'O código não conferiu. Tenta de novo, com calma (' + (r.restam != null ? r.restam : '') + ' de 5).';
      LEV.mostrarErro('a2erro', msg);
      qsa('#otp input').forEach(function (x) { x.value = ''; x.classList.remove('cheia'); }); qsa('#otp input')[0].focus();
    } catch (e) {
      var er = LEV.erro(e);
      if (er.code === 'JA_TEM') { LEV.mostrarErro('a2erro', er.message + ' <a href="/minha-conta/">Entrar na minha conta →</a>'); return; }
      falhou(e, 'a2erro');
    } finally { F.codigoPedido = false; }
  }
  async function reenviar() { try { await pedirCodigo(); LEV.toast('Código reenviado.'); } catch (e) { falhou(e, 'a2erro'); } }

  /* ───── A3 · pagar ─────
     Regra do dono (08/12/2026): o menor tempo e o menor número de toques. O Pix e o botão do cartão aparecem na própria
     tela; enquanto preparam, só "Gerando seu Pix…" / "Preparando o pagamento no cartão…", sem botão de WhatsApp.
     A tela desenha só o que ls_site_estado devolve: cada consulta também faz o banco colher as respostas do Asaas
     (ls_pag_pulso), e forma_pronta diz que o Asaas já está na forma da aba aberta. Sem isso o link do cartão abriria
     a fatura ainda no Pix, e o Pix antigo ficaria na tela depois de uma troca. */
  var PONTOS = '<span class="pontinhos"><span></span><span></span><span></span></span>';
  var DEMORA = '<p class="dica demora" style="display:none">Está demorando mais que o normal. Se preferir, toque em “Fale com a gente”, no fim da página.</p>';

  function montarA3(cob, meio) {
    tela('t-a3', 3);
    F.valor = cob && cob.valor != null ? cob.valor : F.cfg.mensalidade;
    $('a3valor').textContent = LEV.brl(F.valor);
    F.meio = meio === 'pix' ? 'pix' : 'cartao';   // sem escolha, o banco também parte do cartão
    F.meioServ = F.meio; F.est = null; F.epoca = 0; F.fim = false; F.a3 = true; F.desde = Date.now();
    F.naTela = { cartao: undefined, pix: undefined };
    mostrarAba(); desenhar();
    agendar(300);
  }
  function mostrarAba() {
    qsa('#abas button').forEach(function (b) { b.classList.toggle('ativa', b.getAttribute('data-meio') === F.meio); });
    $('pag-cartao').classList.toggle('ativa', F.meio === 'cartao'); $('pag-pix').classList.toggle('ativa', F.meio === 'pix');
  }
  function trocarAba(meio) {
    meio = meio === 'pix' ? 'pix' : 'cartao';
    if (meio === F.meio) return;
    F.meio = meio; F.est = null; F.epoca++; F.desde = Date.now();   // o que o banco disse valia para a outra forma
    mostrarAba(); desenhar();
    enviarMeio();
  }
  /* Uma chamada por vez, e só a última escolha vai: quem toca em Pix, Cartão e Pix de novo faz uma troca, não três. */
  async function enviarMeio() {
    if (F.enviando) return;
    F.enviando = true;
    try {
      while (F.meio !== F.meioServ) {
        var alvo = F.meio;
        await LEV.rpc('ls_site_pagamento_escolher', { p_token: F.token, p_meio: alvo, p_sessao: LEV.sessao() });
        F.meioServ = alvo;
      }
    } catch (e) {
      LEV.toast(LEV.erro(e).message);
      F.meio = F.meioServ; mostrarAba();   // a escolha não chegou ao banco: a tela volta para a forma que ele tem
    } finally {
      F.enviando = false; F.est = null; F.epoca++; F.desde = Date.now();
      desenhar(); agendar(0);
    }
  }
  function pronto() { return !!(F.meio === 'cartao' ? F.naTela.cartao : F.naTela.pix); }
  function desenhar() {
    var cob = (F.est && F.est.cobranca) || {}, plat = cob.plataforma || {};
    var pronta = !!F.est && F.est.forma_pronta !== false && F.meio === F.meioServ;
    var url = (F.meio === 'cartao' && pronta && plat.checkout_url) || null;
    var pix = (F.meio === 'pix' && pronta && cob.pix_copia_cola) || null;
    if (url !== F.naTela.cartao) { F.naTela.cartao = url; desenharCartao(url); }
    if (pix !== F.naTela.pix) { F.naTela.pix = pix; desenharPix(pix); }
    var lento = !pronto() && Date.now() - F.desde > 45000;
    qsa('#t-a3 .demora').forEach(function (d) { d.style.display = lento ? '' : 'none'; });
  }
  function desenharCartao(url) {
    var h = '<div class="aviso-neutro">O cartão é digitado na página segura do Asaas, a nossa plataforma de pagamento — os dados nunca passam por aqui. Ele fica guardado para as próximas mensalidades, cobradas sozinhas todo mês, sem ocupar o limite.</div>';
    $('cartaoCorpo').innerHTML = url
      ? h + '<a class="btn btn-pri btn-bloco" target="_blank" rel="noopener" href="' + url + '">Pagar ' + LEV.brl(F.valor) + ' no cartão</a><div class="aguardando" style="margin-top:14px">' + PONTOS + ' Aguardando a confirmação</div>'
      : h + '<div class="aguardando">' + PONTOS + ' Preparando o pagamento no cartão…</div>' + DEMORA;
  }
  function desenharPix(pix) {
    var px = $('pixCorpo');
    var empurraCartao = '<div class="aviso-neutro" style="margin:0 0 12px"><b>No cartão você nunca mais pensa nisso:</b> a mensalidade passa sozinha todo mês, sem ocupar o limite. <a href="#" onclick="FLUXO.trocarAba(\'cartao\');return false">Pagar no cartão</a></div>';
    if (!pix) { px.innerHTML = empurraCartao + '<div class="aguardando">' + PONTOS + ' Gerando seu Pix…</div>' + DEMORA; return; }
    px.innerHTML = empurraCartao + '<div id="qr"><div class="qr-in"></div></div><button class="btn btn-sec btn-bloco" id="btnCopiarPix">Copiar código Pix</button><div class="pix-copia"></div><div class="aviso-neutro"><b>1.</b> Toque em "Copiar código Pix" · <b>2.</b> App do banco → Pix → Copia e Cola · <b>3.</b> Cole e confirme — a confirmação chega aqui sozinha.</div><div class="aguardando">' + PONTOS + ' Aguardando o banco confirmar</div>';
    LEV.qs('.pix-copia', px).textContent = pix;
    /* QR que o leitor do banco consegue ler: nível M (o usual do Pix), desenhado grande e mostrado a 220 px, dentro de
       uma moldura branca (a margem que os leitores pedem) e sem cantos cortados. No nível padrão da biblioteca (H) ela
       quebra com códigos de 192 a 217 caracteres e o quadro ficava em branco; os do Asaas vistos até 09/12/2026
       tinham 189 e 272. */
    var qr = $('qr'), desenhou = false;
    if (window.QRCode) { try { new QRCode(LEV.qs('.qr-in', qr), { text: pix, width: 880, height: 880, colorDark: '#232043', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M }); desenhou = true; } catch (e) { } }
    if (!desenhou) qr.style.display = 'none';   // sem QR, nada de quadro vazio: fica o copia e cola
    $('btnCopiarPix').onclick = function () { copiar(pix); };
  }
  function copiar(txt) {
    function naMao() {   // navegador sem a área de transferência nova (alguns navegadores de dentro de aplicativos)
      var t = document.createElement('textarea'), ok = false;
      t.value = txt; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e) { }
      t.remove(); return ok;
    }
    var p = navigator.clipboard && navigator.clipboard.writeText
      ? navigator.clipboard.writeText(txt).then(function () { return true; }, naMao)
      : Promise.resolve(naMao());
    p.then(function (ok) { LEV.toast(ok ? 'Código Pix copiado' : 'Não deu para copiar sozinho. Segure o dedo no código e copie.'); });
  }
  /* Consulta: de 1 em 1 s enquanto prepara (é ela que faz o banco colher as respostas do Asaas), mais calma depois. */
  function ritmo() {
    if (document.hidden) return 10000;   // aba escondida (a pessoa foi ao app do banco): quase parada; na volta, confere na hora
    var s = (Date.now() - F.desde) / 1000;
    if (pronto()) return s < 900 ? 3000 : 8000;
    return s < 45 ? 1000 : s < 180 ? 3000 : 6000;
  }
  function agendar(ms) { clearTimeout(F.poll); if (F.fim) return; F.poll = setTimeout(verificarEstado, ms == null ? ritmo() : ms); }
  async function verificarEstado() {
    if (F.fim) return;
    if (F.verificando) { F.deNovo = true; return; }
    F.verificando = true; F.deNovo = false;
    var ep = F.epoca;
    try {
      var r = await LEV.rpc('ls_site_estado', { p_token: F.token });
      if (r.assinatura && r.assinatura !== 'aguardando_pagamento') { F.dados.assinatura = { situacao: r.assinatura }; F.dados.proximo_vencimento = r.proximo_vencimento; montarA4(r); return; }
      /* resposta pedida antes de uma troca de aba não vale: ela fala da forma antiga */
      if (ep === F.epoca && F.meio === F.meioServ && r.cobranca) { F.est = r; if (r.cobranca.valor != null) F.valor = r.cobranca.valor; }
      desenhar();
    } catch (e) { }
    finally { F.verificando = false; agendar(F.deNovo ? 0 : null); }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && F.a3 && !F.fim) agendar(0); });

  /* ───── A4 ───── */
  function montarA4(r) {
    F.fim = true; clearTimeout(F.poll);
    tela('t-a4', 4);
    var nome = (r && r.primeiro_nome) || (F.dados && F.dados.primeiro_nome) || '';
    $('a4titulo').textContent = 'Tudo certo' + (nome ? ', ' + nome : '') + '.';
    var venc = (r && r.proximo_vencimento) || (F.dados && F.dados.proximo_vencimento);
    $('a4venc').textContent = venc ? 'Próxima mensalidade em ' + LEV.dataBR(venc) : 'Mensalidade todo mês, no mesmo dia';
    LEV.evento('a4_confirmado', location.pathname, F.token);
    montarOrigem();
  }

  /* ───── A4 · como conheceu (comissão e indicação) ───── */
  async function montarOrigem() {
    try {
      var r = await LEV.rpc('ls_site_origem_opcoes', { p_token: F.token });
      if (!r || !r.pode) return;
      var sel = $('origemSel'), ops = [];
      (r.secretarias || []).forEach(function (s) { ops.push(['secretaria:' + s.id, 'Secretária ' + s.nome]); });
      ops.push(['assinante', 'Um amigo que já é assinante'], ['instagram', 'Instagram'], ['google', 'Google'], ['outro', 'Outro']);
      ops.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); });
      LEV.mascara($('origemWhats'), LEV.mWhats);
      $('origemBox').style.display = '';
    } catch (e) { }
  }
  function origemMudou() {
    var v = $('origemSel').value;
    $('origemAss').style.display = v === 'assinante' ? '' : 'none';
    $('origemErro').classList.remove('mostrar');
    $('btnOrigem').disabled = !v;
  }
  async function enviarOrigem() {
    var v = $('origemSel').value, b = $('btnOrigem'), er = $('origemErro');
    if (!v) return;
    var args = { p_token: F.token, p_origem: v.indexOf('secretaria:') === 0 ? 'secretaria' : v };
    if (args.p_origem === 'secretaria') args.p_secretaria = v.slice(11);
    if (v === 'assinante') {
      args.p_nome = $('origemNome').value.trim(); args.p_whatsapp = LEV.soDigitos($('origemWhats').value);
      if (args.p_nome.length < 2 || args.p_whatsapp.length < 10) { er.textContent = 'Coloque o nome e o WhatsApp (com DDD) de quem te indicou.'; er.classList.add('mostrar'); return; }
    }
    b.disabled = true; er.classList.remove('mostrar');
    try {
      var r = await LEV.rpc('ls_site_origem_declarar', args);
      if (r && r.ok === false) {
        er.textContent = r.restam > 0 ? 'Não achamos esse assinante. Confira o primeiro nome e o WhatsApp dele(a).' : 'Não achamos esse assinante. Escolha outra opção.';
        if (!(r.restam > 0)) { var o = LEV.qs('#origemSel option[value="assinante"]'); if (o) o.remove(); $('origemSel').value = ''; origemMudou(); }
        er.classList.add('mostrar'); b.disabled = !$('origemSel').value; return;
      }
      $('origemBox').style.display = 'none'; $('origemOk').style.display = '';
      LEV.evento('a4_origem', location.pathname, F.token);
    } catch (e) { er.textContent = LEV.erro(e).message; er.classList.add('mostrar'); b.disabled = false; }
  }

  /* ───── liga ───── */
  LEV.mascara($('a0cpf'), LEV.mCpf); LEV.mascara($('vCpf'), LEV.mCpf); LEV.mascara($('a0whats'), LEV.mWhats);
  ligarOtp();
  $('chkAceite').addEventListener('change', function () { $('btnAceitar').disabled = !this.checked; });
  window.FLUXO = { validarA0: validarA0, validarA1: validarA1, toggleMembro: toggleMembro, addMembro: addMembro, reenviar: reenviar, trocarAba: trocarAba, origemMudou: origemMudou, enviarOrigem: enviarOrigem };
  init();
})();
