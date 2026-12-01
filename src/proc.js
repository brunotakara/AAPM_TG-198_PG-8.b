/* =====================================================================
   COMO REALIZAR CADA MEDIDA — resumo em português (paráfrase) de
   AAPM MPPG 8.b (Krauss et al., JACMP 2023) e TG-198 (Hanley et al., Med Phys 2021).
   Cada parágrafo indica a fonte. Quando as duas divergem, há um parágrafo por fonte.
   ===================================================================== */
const B = 'PG 8.b + TG-198', PG = 'PG 8.b', TG = 'TG-198';
const PROC = {
  /* ------------------------------ DIÁRIO ------------------------------ */
  'D-DOS-01': [
    [TG, 'Use o dispositivo diário (fantoma com várias câmaras/diodos) sempre na mesma geometria, descrita por escrito: energia, taxa de dose, MU, campo, DFS, ângulos, posição na mesa, buildup e orientação. Não deixe o dispositivo na mesa durante o warm-up, para não irradiar a eletrônica. Para elétrons de baixa energia, o buildup não deve cair na queda distal da PDP. Registre leitura, T/P e offset e compare com o baseline. Fora de ±3% (mas dentro de ±5%), uma segunda pessoa repete; se persistir, o físico médico responsável investiga.'],
    [PG, 'Meça todos os feixes clínicos, ou ao menos os usados no dia, garantindo que nenhum feixe seja usado sem checagem. O baseline do dispositivo diário deve estar vinculado à calibração TG-51 (sistema terciário rastreado ao primário).']
  ],
  'D-MEC-01': [
    [TG, 'Posicione um cubo/fantoma com marcações no isocentro usando retículo (crosshair) e campo de luz e verifique a coincidência de cada laser com as marcas. O front pointer é uma referência mecânica mais rigorosa, porém mais lenta. Tolerância: 2 / 1,5 / 1 mm (nIMRT / IMRT / SRS).'],
    [PG, 'Vale para qualquer sistema de posicionamento usado no dia (lasers, IGRT, SGRT). Se os lasers forem usados no posicionamento final, devem coincidir com o isocentro em até 2 mm (fora de SRS/SBRT).']
  ],
  'D-MEC-02': [
    [TG, 'Coloque uma superfície no isocentro (100 cm) alinhada ao retículo (crosshair) e confira a leitura do ODI. Os lasers coronais devem "rasar" a superfície iluminada, o que pressupõe lasers já verificados.'],
    [PG, 'Verifique ao menos uma distância se o ODI for usado no dia (clínica ou QA). Um ODI fora do limite não precisa atrasar o tratamento se o físico médico responsável avaliar que não há impacto clínico.']
  ],
  'D-MEC-03': [
    [TG, 'Ilumine papel milimetrado, um template de campos ou a superfície do dispositivo diário posicionado no isocentro e compare o campo de luz com o indicador de cada jaw. Se usar o dispositivo para medir o campo de radiação, coloque a superfície no isocentro, e não o plano dos detectores.'],
    [PG, 'Verifique cada jaw individualmente para pelo menos um ajuste de colimador; pode ser o mesmo campo usado no dispositivo diário. É uma inspeção visual para detectar erros grosseiros (2 mm por jaw).']
  ],
  'D-SEG-01': [
    [TG, '(a) Com o feixe ligado (ex.: no warm-up), abra a porta: o feixe deve cortar imediatamente. (b) Com a porta aberta, tente ligar o feixe: deve permanecer desligado. Confirme pelo console e pelo monitor de área. O mesmo teste serve para o indicador de beam-on.'],
    [PG, 'Diariamente, confirme que o feixe termina se a porta for aberta.']
  ],
  'D-SEG-02': [
    [TG, 'Diário: com a porta aberta, acione o fechamento e, de uma posição segura, ative o dispositivo de parada de emergência (barra, sensor de proximidade ou de movimento) com a porta a meio caminho. A porta deve parar.'],
    [PG, 'Anual (frequência definida pelo físico médico responsável conforme o tipo de porta): verifique que a porta para ou reverte quando obstruída e teste a abertura de emergência (bateria, abertura manual etc.).']
  ],
  'D-SEG-03': [
    [B, 'Coloque um dispositivo sonoro na mesa (ou peça a alguém para falar) e, do console, confirme imagem e som. Depois fale pelo intercomunicador do console e confirme que é ouvido na sala. O PG 8.b exige ao menos um canal de áudio e um de vídeo funcionando para uso clínico.']
  ],
  'D-SEG-04': [
    [B, 'Com a porta fechada, confirme que os indicadores de beam-on (console e porta) acendem com o feixe ligado e apagam com ele desligado; pode haver indicadores separados para MV e kV. O PG 8.b pede, anualmente, a verificação de todos os indicadores dentro e fora da sala.']
  ],
  'D-SEG-05': [
    [PG, 'Teste um dispositivo anticolisão por dia, em rodízio, de modo que todos sejam verificados rotineiramente: laserguard, touch guards do braço de imagem e do EPID. Os touch guards dos cones de elétrons são vistos no anual ([[A-MEC-07|M12]]).']
  ],
  'D-SEG-06': [
    [TG, 'Do lado de fora, com a porta fechada, confirme que o monitor de área indica ausência de radiação com o feixe desligado e acende com o feixe ligado.']
  ],
  'D-SEG-07': [
    [TG, 'Acople o acessório estereotáxico com um feixe não estereotáxico programado: o equipamento deve gerar interlock. Siga o procedimento do fabricante, programe um feixe estereotáxico e entregue uma dose de QA. Remova o acessório e tente entregar de novo: o feixe deve ser bloqueado. A critério do físico médico responsável, faça apenas nos dias com procedimentos estereotáxicos.']
  ],
  'D-CUN-01': [
    [PG, 'Verifique a funcionalidade das cunhas internas ou formadas pelo colimador. Se o dispositivo diário permitir, meça o output da cunha mais íngreme e compare com o baseline do anual (2%).'],
    [TG, 'Para EDW / cunha virtual / universal: execute um campo com cunha e confirme que a entrega ocorre sem interlocks (checagem funcional de software).']
  ],

  /* ------------------------------ SEMANAL ------------------------------ */
  'S-MLC-01': [
    [PG, 'Faça um picket fence quantitativo (ou teste equivalente) em vários ângulos de gantry ou em arco, para detectar erros por gravidade, em todas as lâminas e backup jaws, em posições clinicamente relevantes. O teste só visual não basta, a menos que inclua uma referência com deslocamento conhecido de 0,5 mm. A análise de log files sozinha não substitui a medida. Acompanhe a tendência semanal das posições.'],
    [TG, 'O picket fence qualitativo, feito com EPID ou filme, procura desalinhamentos visíveis entre as faixas; o TG-198 sugere combinar com o QA da manhã.']
  ],

  /* ------------------------------ MENSAL ------------------------------ */
  'M-DOS-01': [
    [TG, 'Use câmara e eletrômetro calibrados (ADCL/SSDL, até 2 anos, ou com calibração cruzada) em água ou água sólida, na geometria da calibração anual (DFS/DFI, profundidade próxima da do TG-51). Deixe fantoma e câmara equilibrarem com a temperatura da sala e aqueça o eletrômetro (10–15 min). Faça 3 leituras por energia, com variação de até ±0,5%. Aplique as correções (kTP etc.) e expresse o resultado em cGy/MU. Ajuste o output se passar de ±2% e repita a medida. Após qualquer ajuste, reverifique o dispositivo diário.'],
    [PG, 'O sistema secundário (água sólida ou água) deve estar vinculado ao primário (TG-51). O físico médico responsável deve definir um limiar menor, de tolerância, a partir do qual recalibra o feixe.']
  ],
  'M-DOS-02': [
    [TG, 'Faça junto com o output mensal, na mesma montagem. Compare a contagem da câmara monitora secundária com a primária (tolerância ±2%) e confira visualmente o contador de MU de backup do console, que deve ser idêntico ao primário.']
  ],
  'M-DOS-03': [
    [TG, 'Na montagem do output mensal, meça na taxa de dose clínica padrão e nas taxas usadas em outras técnicas (SRS, IMRT, EDW) e compare o output por MU entre elas (±2%). Em FFF, atenção à saturação do eletrômetro em taxas muito altas. Não se aplica a máquinas nIMRT.']
  ],
  'M-DOS-04': [
    [TG, 'Use o dispositivo diário ou um arranjo (array, EPID) com baseline próprio e sempre a mesma geometria e equipamento. Meça no mínimo o eixo central e quatro pontos a 80% da largura do campo, nos eixos radial e transversal. Aplique as correções do detector e calcule o desvio de cada ponto em relação à razão off-axis do baseline (±1%). Repita para todas as energias de fótons e elétrons.'],
    [PG, 'Mensalmente, revise as medidas off-axis diárias ou meça o perfil com outro dispositivo (limite de 2%). Sem dispositivo diário, meça um ponto fora do eixo a pelo menos metade da distância à borda (ex.: ±2,5 cm em 10x10), alternando a direção a cada dia.']
  ],
  'M-DOS-05': [
    [TG, 'Junto com o output de elétrons: faça uma série de 3 leituras numa segunda profundidade conhecida e calcule a razão entre essa leitura e a da profundidade de calibração. Compare com o baseline (±2% da razão ou ±2 mm). Pode-se usar um array com filtros de energia.'],
    [PG, 'Se o dispositivo diário monitora a energia de elétrons, revise as medidas diárias; senão, meça. O critério é uma mudança equivalente a menos de 2 mm em R50.']
  ],
  'M-DOS-06': [
    [PG, 'Revise a constância de energia do dispositivo diário. Se não houver, use um método que avalie %dd(10)x ou equivalente (TPR20/10, ou indiretos como TPR15/5), correlacionado aos dados de referência. Limite: 1% de mudança relativa em relação ao baseline do anual ou ao TPS.']
  ],
  'M-DOS-07': [
    [PG, 'Para cada energia usada em entregas dinâmicas, teste mensalmente os componentes de controle dinâmico: velocidade de gantry × taxa de dose e velocidade das lâminas × taxa de dose (ex.: planos DICOM de teste do fabricante). Compare cada região com um campo aberto de mesmo objetivo de dose. Em IMRT sliding window sem VMAT, use o equivalente com gantry estático. As energias podem ser alternadas mês a mês. O limite é 3% (ou especificação do fabricante); se este teste substituir o [[A-DOS-12|D8]], passa a ser 2%.']
  ],
  'M-MEC-01': [
    [TG, 'Use filme com as bordas do campo de luz marcadas (caneta ou alfinete) ou com marcadores radiopacos alinhados à luz, ou um dispositivo eletrônico / imagem MV com software capaz de resolver menos que a tolerância. Teste campos simétricos e assimétricos com a mesma tolerância (±2 mm por jaw), para todas as energias de fótons com setup clínico pela luz.'],
    [PG, 'Exige no mínimo anualmente (jaws e MLC) e após qualquer serviço em espelho, lâmpada ou cabeçote; com mais frequência se a luz for muito usada clinicamente ou em outros testes. O físico médico responsável pode adotar limite mais apertado que 2 mm.']
  ],
  'M-MEC-02': [
    [TG, 'Primeiro determine o isocentro mecânico pelo walk-out do retículo (crosshair) sagital (walk-out = deslocamento da projeção do retículo sobre uma superfície enquanto o gantry gira ±45°): ajuste a altura da mesa até a projeção não se mover; ou use o front pointer. Nivele o colimador (nível ou marcas a ~130 cm). Com todos os eixos em zero, alinhe uma ferramenta de lasers ao retículo e verifique cada laser. Verifique também fora do plano do isocentro, onde ficam as marcas de pele. Em SRS/SBRT com lasers como setup primário, use Winston-Lutz.'],
    [PG, 'O físico médico responsável pode monitorar a avaliação diária (limite mais apertado, de 1 mm) ou avaliar independentemente o sistema de posicionamento com 1 mm.']
  ],
  'M-MEC-03': [
    [TG, 'Colimador: com a mesa a 130 cm e as marcas usadas para nivelar o colimador, gire ±90° e alinhe o retículo (crosshair) às marcas, anotando o display; alternativamente, use um nível com gantry a 90°/270°, girando-o 180° para anular o erro do nível. Gantry: apoie um nível no suporte de acessórios nos 4 ângulos cardeais, também girando 180°. Seja mais rigoroso a 0°/180° em tratamentos a distância estendida e a 90°/270° em TBI/TSET. Tolerância ±1°.'],
    [PG, 'Teste nos ângulos cardeais, incluindo o encoder separado do sistema de imagem, se houver. Limite: 0,5°.']
  ],
  'M-MEC-04': [
    [PG, 'Se o graticulado físico for usado clinicamente, confirme que está correto dentro de 2 mm. Se só houver graticulado digital, siga o MPPG 2.']
  ],
  'M-MEC-05': [
    [TG, 'Com campo 10x10 e papel milimetrado/template a 100 cm, registre a projeção do centro do retículo (crosshair) nos ângulos de colimador 0°, 90° e 270°. O resultado é o raio do menor círculo que contém todas as projeções (≤1 mm).'],
    [PG, 'Teste se o retículo (crosshair) marca o eixo central no paciente, se o ODI for usado no setup ou se o retículo servir de referência no QA. O walk-out (deslocamento da projeção do retículo ao girar o colimador) deve ser menor que 2 mm, de modo que o retículo fique sempre a até 1 mm do eixo de rotação do colimador.']
  ],
  'M-MEC-06': [
    [TG, 'Longitudinal e lateral: papel milimetrado/régua a 100 cm alinhado ao retículo (crosshair); desloque a mesa uma distância conhecida (ex.: 15 cm) e compare com o display. Vertical: use ODI e front pointer, subindo e descendo ±10 cm. Rotação: escala mecânica do piso a ±90° ou, se não for confiável, alinhe o retículo sagital ao deslocamento longitudinal da mesa. Inclua um teste absoluto (ex.: leitura vertical a 100 cm de DFS no tampo).'],
    [PG, 'Absoluto: sem mudança na leitura de posições clínicas conhecidas (2 mm / 1°). Relativo: mover distâncias conhecidas (ex.: 20 cm e 30°) com 1 mm e 0,5°; pode deslocar um fantoma e retorná-lo pelo sistema de posicionamento. Dispensável se o MPPG 2 (IGRT) já cobre os deslocamentos.']
  ],
  'M-MEC-07': [
    [TG, 'Alinhe papel milimetrado/template ao retículo (crosshair) (colimador 0°, 100 cm). Ajuste os jaws para vários tamanhos que cubram a faixa clínica e compare com o display, para jaws superiores e inferiores.'],
    [PG, 'Pelo menos dois ajustes na faixa clínica, incluindo o menor campo usado (inclusive jaw tracking), de preferência com o campo de radiação (filme ou EPID). Limite: 2 mm por jaw ou o desvio acumulado que cause 2% no fator de output, o que for menor. Com campos <3x3 cm, garanta também simetria de 1 mm.']
  ],
  'M-MEC-08': [
    [TG, 'Com o mesmo setup do simétrico, posicione cada jaw individualmente em 0,0 (eixo central) e em 10,0 cm e compare a borda com o display. Para match de campos no eixo central, a tolerância é ±1 mm por jaw.']
  ],
  'M-MEC-09': [
    [TG, 'Gire colimador e gantry até a combinação que deixa a trava voltada para o chão. Insira cada cunha e a bandeja de blocos no slot e confirme que ficam travadas com segurança. Repita para todas as cunhas e para a bandeja.']
  ],
  'M-MEC-10': [
    [TG, 'Com gantry a 0°, insira a bandeja com bloco e confirme a trava. Meça o desvio do eixo marcado na bandeja em relação ao retículo (crosshair) a 0°, 90°, 180° e 270°, com a trava voltada para o chão a 90°/270° (±2 mm). Pode ser omitido se não houver pacientes tratados com blocos.']
  ],
  'M-CUN-01': [
    [TG, 'Verificação visual (só com campo de luz visível; abra o colimador além da cunha e meça a sombra da borda) ou dosimétrica no eixo central ou off-axis, comparando com o baseline. Meça girando a cunha ou o colimador 180° e compare a média das duas leituras. Use a cunha de 60°. Tolerância: ±2 mm visual e ±2% dosimétrico.'],
    [PG, 'Para cunhas físicas externas: verifique o posicionamento da cunha na bandeja, da bandeja e da trava no cabeçote, por exemplo com marcas riscadas. Teste todas as cunhas clínicas; a repetibilidade deve ser de 1 mm.']
  ],
  'M-CUN-02': [
    [TG, 'Com uma bandeja em branco, compare a marcação com o retículo (crosshair), ou faça uma verificação dosimétrica contra uma distribuição conhecida (câmara no eixo, array, filme ou EPID). Tolerância de ±1 mm no isocentro.']
  ],
  'M-SEG-01': [
    [TG, 'Laserguard: ligue o sistema, coloque um fantoma na mesa próximo ao colimador (ex.: 10 cm) e gire o gantry em direção a ele; o movimento deve parar antes da colisão. Touch guard: gire o gantry e pressione cada sensor; com ele acionado, tente mover gantry, colimador e mesa, que devem ficar bloqueados. Repita para todos os sensores.']
  ],
  'M-GAT-01': [
    [TG, 'Com o paciente de QA no software de gating (traço respiratório de um fantoma oscilante com bloco marcador) e a mesma montagem do output mensal, meça o output com o feixe com gating e compare com o feixe estático sem gating (±2%).']
  ],
  'M-GAT-02': [
    [TG, 'Com o fantoma oscilante e as janelas de fase/deslocamento definidas, observe o feixe: ele deve ligar e desligar nas fases/limiares configurados.']
  ],
  'M-GAT-03': [
    [TG, 'Coloque o bloco marcador (RPM) ou outro substituto (cinta Anzai, espirômetro) no fantoma oscilante, abra um paciente de QA e crie uma sessão. O sistema deve exibir o traço respiratório corretamente e permitir ajustar fase e limiares de deslocamento.']
  ],
  'M-GAT-04': [
    [TG, 'Abra o paciente de QA e interrompa a comunicação com o sistema de monitoramento (ex.: tape a câmara ou desconecte o sinal). Tente entregar o feixe com gating: um interlock deve impedir o feixe.']
  ],
  'M-MLC-01': [
    [PG, 'Entregue um plano VMAT ou IMRT clinicamente relevante e complexo num fantoma com um detector pequeno (micro-câmara, cintilador) na região do alvo. Compare a dose pontual medida com a do TPS no mesmo ponto (2%; gama não é suficiente). Basta uma energia; quem faz VMAT e sliding window testa só VMAT.']
  ],
  'M-VMAT-01': [
    [TG, 'Transfira o plano do paciente para o fantoma no TPS, calcule e exporte a dose DICOM. Entregue no acelerador com fantoma, filme ou EPID e compare medido × calculado pelos critérios do TG-218. Avalie ao menos um plano VMAT por mês por máquina; sem pacientes, use o de um paciente prestes a iniciar ou o plano do anual.']
  ],

  /* ------------------------------ ANUAL ------------------------------ */
  'A-CFG-01': [
    [PG, 'Revise anualmente todas as definições do controlador estabelecidas no comissionamento e no TPS: offsets das lâminas do MLC, ajustes de colimador por aplicador de elétrons, parâmetros de feixe e interlocks. Faça a mesma revisão após atualizações ou upgrades de software, que respondem por parte importante dos incidentes relatados.']
  ],
  'A-DOS-01': [
    [B, 'Calibração absoluta pelo TG-51 (ou sucessor) em água, com câmara e eletrômetro rastreados (calibração em até 2 anos). Corrija antes qualquer mudança de energia ou perfil detectada. Resultado dentro de 1% do esperado no TPS (ex.: 1,000 cGy/MU em dmax, 10x10, DFS 100). Em seguida, intercompare os sistemas secundário (mensal) e terciário (diário) para restabelecer os baselines.'],
    [PG, 'A calibração anual deve ser validada externamente (TLD/OSLD do IROC, outro físico médico com equipamento independente ou equivalente).']
  ],
  'A-DOS-02': [
    [TG, 'Em tanque de água com câmara de alta resolução (ou filme/array, se o baseline foi feito com o mesmo dispositivo). Meça no mínimo 10x10 e 40x40 (ou o maior campo) em dmax e 10 cm. No 1º anual, meça 5x5, 10x10, 20x20 e 40x40; nos seguintes, basta um campo ≥30x30 junto com a PDP. Calcule com a mesma fórmula do comissionamento (80% da largura) e compare com o baseline (±1%). FFF segue o mesmo método.'],
    [PG, 'Prefere comparar o perfil medido diretamente ao do TPS (ver [[A-DOS-04|A-DOS-04]]) e mantém planura e simetria como métricas de acompanhamento e de comunicação com o fabricante.']
  ],
  'A-DOS-03': [
    [TG, 'Em água com câmara de alta resolução (ou filme/array com baseline próprio). Use o maior aplicador de cada energia, numa profundidade (de referência ou a do comissionamento). Avalie os 80% centrais nos eixos in-plane e cross-plane com a mesma fórmula do comissionamento (±1%). No 1º anual, use dois aplicadores (10x10 e 25x25).']
  ],
  'A-DOS-04': [
    [PG, 'Em água ou com array calibrado de modo a permitir comparação com o TPS. No mínimo o maior campo possível (ex.: 30x30 fótons, 25x25 elétrons), além de uma profundidade sem contaminação eletrônica (fótons) ou uma clínica (elétrons), e o menor campo clínico (inclui jaw tracking). Compare com o perfil calculado no TPS em fantoma virtual de água: dentro de 2% nos 80% centrais. Sem ferramenta de comparação, compare ponto a ponto, com no mínimo 4 pontos por direção (os pontos de 80% da FWHM e os pontos médios até o eixo). Se no comissionamento o modelo já estava perto de 2%, use 1% do valor obtido no comissionamento.']
  ],
  'A-DOS-05': [
    [TG, 'Em tanque de água, adquira PDP (ou TMR) ao menos no campo de calibração (10x10) para cada energia de fótons e compare com o baseline do comissionamento (PDP10 ou TMR20/10, ±1%). Se a planura foi usada no comissionamento como substituto de qualidade de feixe, o mesmo dispositivo pode ser usado.'],
    [PG, 'Medida de dois pontos (TPR20/10 ou %dd(10)x) ou, idealmente, curva completa em água nas condições de referência, comparada ao TPS no ponto de referência (1%).']
  ],
  'A-DOS-06': [
    [TG, 'Mesmo setup da qualidade de fótons: adquira curvas de profundidade (ao menos nos aplicadores 10x10 e 25x25) e compare o R50 medido com o baseline (±1 mm).'],
    [PG, 'Medida pontual de I50/R50 ou curva completa de ionização. Se a medida pontual indicar mudança maior que 2 mm, confirme com varredura completa em água.']
  ],
  'A-DOS-07': [
    [TG, 'Reproduza as condições do comissionamento (DFS/DFI, profundidade, fantoma). Meça o 10x10 de referência com 3 leituras (variação até ±0,5%) e depois o menor campo clínico, um intermediário e o maior (ex.: 2x2, 10x10, 20x20, 40x40). Divida cada leitura pela do 10x10 e compare com os fatores do comissionamento: ±2% para campos <4x4 e ±1% para ≥4x4. Em campos pequenos, use detectores adequados (micro-câmara, diodo, cintilador).']
  ],
  'A-DOS-08': [
    [PG, 'Valide o fator de output de um campo pequeno definido por MLC (2x2 ou menor) contra o TPS nas mesmas condições (2%; para 1x1 ou menor, 5%). Use detector e fatores de correção adequados (TRS-483, TG-155, MPPG 9) e reconheça quando o equipamento disponível não é apropriado. O PG 8.b (D11) também pede validar o menor campo definido por jaws, incluindo jaw tracking.']
  ],
  'A-DOS-09': [
    [TG, 'Nas condições do comissionamento (normalmente em dmax e normalizado ao aplicador 10x10 ou ao de referência da clínica), meça o menor aplicador clínico, o de referência e o maior. Compare com os fatores do comissionamento (±2%). Repita para cada energia.']
  ],
  'A-DOS-10': [
    [TG, 'Teste toda a faixa de MU usada clinicamente, em feixes estáticos e segmentados (step-and-shoot, field-in-field). Por exemplo, entregue 400 MU como referência e depois séries de poucas MU (ex.: 2 MU repetidas) e compare a dose por MU. Tolerância ±2% acima de 5 MU e ±5% entre 2 e 4 MU.'],
    [PG, 'A dose/MU deve ficar dentro de 2% da obtida na calibração em toda a faixa clínica. Para campos segmentados, varie as MU por segmento até o mínimo permitido e compare com o campo estático de mesmo tamanho ou com o TPS.']
  ],
  'A-DOS-11': [
    [B, 'Para cada energia de elétrons, entregue a faixa de MU usada clinicamente no setup de referência e compare a dose por MU com a da calibração (±2%).']
  ],
  'A-DOS-12': [
    [PG, 'Teste toda a faixa de taxas de dose clínicas (estáticas e a faixa permitida em entregas dinâmicas) e compare com a taxa de calibração (±2%). Os testes de controle dinâmico ([[M-DOS-07|D5]]) podem bastar.'],
    [TG, 'Na montagem do output, meça em cada taxa de dose disponível e normalize pela taxa clínica padrão. Atenção à saturação do eletrômetro com FFF.']
  ],
  'A-DOS-13': [
    [TG, 'Opções: dispositivo diário montado no gantry, câmara no ar com capa de buildup no isocentro, câmara ou filme em água sólida, ou fantomas cilíndricos. Meça no mínimo nos 4 ângulos cardeais e compare com gantry 0° (±1%).'],
    [PG, 'Pode-se deitar o fantoma de lado na mesa ou usar suporte no gantry. Sem suporte no gantry, aceita-se 2% a 180°.']
  ],
  'A-DOS-14': [
    [B, 'Mesmo método dos fótons, para cada energia de elétrons, comparando com gantry 0° (±1%). O PG 8.b dispensa o gantry a 180° para elétrons se eles não forem usados clinicamente próximos dessa angulação.']
  ],
  'A-DOS-15': [
    [TG, 'Use filme no isocentro com buildup, ou array montado no gantry (ideal) ou apoiado na mesa. Se o array estiver na mesa, a medida a 180° é atenuada pela mesa: posicione-o fora da extremidade ou omita esse ângulo. Compare os pontos off-axis com os de gantry 0° (±1%).'],
    [PG, 'Ângulos convenientes: 90°, 180° e 270°. Sem array, meça um ponto por quadrante (+X, −X, +Y, −Y) a ±5 cm do eixo num campo 20x20. Aceita-se 2% a 180°.']
  ],
  'A-DOS-16': [
    [TG, 'Entregue arcos (não SRS e SRS, conforme o uso) cobrindo a faixa clínica de MU, graus de rotação e MU/grau. Confira no console (ou em log/trajetória) as MU entregues e os ângulos de início e fim. Repita para todas as energias usadas em arco.'],
    [PG, 'Necessário quando o arco é usado sem entrega dinâmica (sem [[M-DOS-07|D5]]). Limite: 2% das MU totais e 2° ao longo do arco.']
  ],
  'A-DOS-17': [
    [TG, 'Com o mesmo setup da linearidade/output, faça 3 leituras com e sem cunha em condições de referência. Calcule a razão (com cunha / aberto) e compare com o fator de transmissão do baseline (±2%). Teste todos os ângulos usados clinicamente.']
  ],
  'A-CUN-01': [
    [PG, 'Meça no mínimo a cunha mais íngreme usada clinicamente, em todas as energias, e compare os pontos off-axis dos 80% centrais com o TPS (2%). Se mais de um jaw puder formar a cunha (ex.: EDW Y1/Y2), teste cada um.']
  ],
  'A-CUN-02': [
    [PG, 'Meça a dose em campos com cunha para um subconjunto de ângulos, em todas as energias (inclusive IN/OUT, se usar outro jaw), por dose absoluta ou fator de cunha, comparando com o TPS (2%).']
  ],
  'A-TBI-01': [
    [TG, 'Entre no modo clínico e programe um tratamento TBI/TSET (ou envie um paciente de teste pelo R&V). Confirme que todos os interlocks são liberados e que a entrega ocorre.'],
    [PG, 'Verifique output, energia e OAF de cada modo especial na geometria clínica, com acessórios. Os limites são os do feixe padrão, salvo limitação documentada e comunicada ao médico. Modos especiais que não sejam mantidos para uso clínico devem ser descomissionados.']
  ],
  'A-TBI-02': [
    [TG, 'TBI: meça PDP/TMR na distância estendida (ex.: fantoma de água sólida, câmara a meia espessura, vários pontos em profundidade) e compare com o comissionamento (±5%). TSET: PDP com câmara de placas paralelas (±3 mm de deslocamento). Avalie também os fatores off-axis no plano de tratamento (±5%).']
  ],
  'A-TBI-03': [
    [TG, 'Calibre o output na distância estendida, com a câmara na posição de tratamento e as condições clínicas (campo, energia, acessórios), e compare com o baseline do comissionamento (±3%). Verifique o efeito de polaridade do sistema de medida.']
  ],
  'A-TBI-04': [
    [TG, 'Com câmara nas condições do modo, faça 3 leituras com e sem cada acessório (bandeja, spoiler, compensadores). Para materiais de espessura variável, como sacos de arroz, teste várias espessuras. Calcule a transmissão e compare com o baseline (±2%). Recalibre os diodos de dosimetria in vivo nas condições de tratamento.']
  ],
  'A-MEC-01': [
    [PG, 'Anualmente ou após serviço, avalie a constância de posição de cada jaw em função da gravidade (folga). Em Elekta, inclua cada banco do MLC. Compare com a especificação do fabricante e entenda o impacto clínico onde jaws definem bordas próximas a órgãos de risco. Outros testes que meçam todos os jaws/bancos no plano afetado pela gravidade podem substituir este.']
  ],
  'A-MEC-02': [
    [TG, 'Monte o front pointer calibrado com gantry a 0° e coloque papel na mesa, quase tocando a ponta. Gire o colimador por toda a faixa, marcando a ponta no papel; as marcas devem caber num círculo com diâmetro menor que a tolerância (±1 mm do baseline). Deixe o pointer montado para os próximos testes.'],
    [PG, 'O PG 8.b avalia a isocentricidade de radiação: prefira Winston-Lutz (raio ≤1 mm). Na falta dele, use star/spoke shot por eixo (círculo com diâmetro <2 mm).']
  ],
  'A-MEC-03': [
    [TG, 'Com o front pointer montado, fixe um segundo pointer de ponta fina na extremidade da mesa, apontando para o isocentro do colimador. Gire o gantry 360° e acompanhe o desvio entre as pontas; os desvios devem caber num círculo menor que a tolerância.'],
    [PG, 'Prefira Winston-Lutz combinando os eixos; na falta dele, faça um star shot de gantry (diâmetro <2 mm).']
  ],
  'A-MEC-04': [
    [TG, 'Logo após o teste do colimador, desloque a mesa longitudinalmente até uma área limpa do papel. Gire a mesa 180° marcando a posição do pointer; as marcas devem caber num círculo menor que a tolerância. Se colimador, gantry e mesa estiverem dentro do limite, o pointer em G0/C0 representa o isocentro mecânico.'],
    [PG, 'Em Varian, o eixo da mesa só precisa ser testado com um dispositivo de colimação (jaws ou MLC).']
  ],
  'A-MEC-05': [
    [TG, 'Faça Winston-Lutz (preferido) ou star shot: posicione a esfera (5–6 mm) no isocentro mecânico (pointer/lasers), adquira imagens com filme ou EPID em vários ângulos de gantry, colimador e mesa, e calcule por software o deslocamento entre o centro da esfera e o centro do campo. Tolerância: ±2 / ±2 / ±1 mm (nIMRT / IMRT / SRS).'],
    [PG, 'O WL deve cobrir todas as combinações clínicas de colimador, gantry e mesa (raio ≤1 mm), com jaws e MLC. Analise a causa de falhas: jaws assimétricos, por exemplo, também reprovam o WL.']
  ],
  'A-MEC-06': [
    [PG, 'O mesmo teste de isocentricidade de radiação ([[A-MEC-05|M11]]), feito com aberturas de MLC. Raio ≤1 mm no WL ou diâmetro <2 mm no star shot. A mesa precisa ser testada só com jaws ou só com MLC.']
  ],
  'A-MEC-07': [
    [PG, 'Para cada cone clínico e todas as energias disponíveis: acople o cone e confirme que o código é lido corretamente e que os jaws vão para a posição certa. Inspecione a integridade física, os touch guards e os interlocks (detecção e codificação de inserts).'],
    [TG, 'Tente selecionar um feixe de elétrons sem aplicador ou com o aplicador errado: o interlock deve impedir a entrega.']
  ],
  'A-MEC-08': [
    [PG, 'Confirme que todo acessório montado no cabeçote (incluindo a bandeja de blocos) trava corretamente e não se desloca a ponto de afetar a dose com a rotação do gantry.']
  ],
  'A-MEC-09': [
    [TG, 'Com a mesa totalmente estendida, marque a posição de referência no isocentro (retículo (crosshair), pointer ou lasers). Distribua uma carga de ~45–70 kg sobre o tampo e meça o afundamento no isocentro e na extensão máxima, comparando com o baseline (±2 mm).'],
    [PG, 'Para mesa robótica, repita anualmente o teste de deslocamento sob carga (ver [[A-MEC-12|A-MEC-12]]).']
  ],
  'A-MEC-10': [
    [TG, 'Fixe papel milimetrado alinhado ao retículo (crosshair) no isocentro e gire a mesa em passos de 45° (até ±90°), usando o retículo e a grade para obter o ângulo real. Compare com o display.']
  ],
  'A-MEC-11': [
    [TG, 'Com a mesa no nível do isocentro, fixe uma trena ao longo de toda a excursão de cada eixo. Projete o retículo (crosshair) na trena e mova a mesa em intervalos, comparando o display com a trena. Registre o percurso máximo de cada eixo (lateral, longitudinal e vertical).']
  ],
  'A-MEC-12': [
    [PG, 'Diário (ou semanal) quando usada em procedimentos de alto risco: verifique os 6 graus de liberdade (1 mm e 0,5°), o que pode ser incorporado ao teste de imagem do MPPG 2. Mensal, se não for testada antes. Anual: repita sob carga relevante, não necessariamente a máxima do fabricante.']
  ],
  'A-MEC-13': [
    [TG, 'Acople cada acessório estereotáxico: o equipamento deve indicar interlock. Libere conforme o fabricante e confirme que o código e os jaws do acessório estão corretos. Entregue uma dose de QA, remova o acessório e confirme que a entrega fica bloqueada. Teste também os bloqueios de movimento (motion lockouts).']
  ],
  'A-SEG-01': [
    [PG, 'Confirme que existe procedimento escrito de emergência e teste anualmente: contador de backup, beam off, botões de emergência (EPO), acionamento redundante da mesa e demais recursos. Parte pode ser feita pela manutenção, mas cabe ao físico médico responsável garantir a execução. Inclua os interlocks exigidos por lei.']
  ],
  'A-SEG-02': [
    [PG, 'O físico médico responsável define quais testes de segurança adicionais são necessários e com que frequência, conforme a prática clínica, as recomendações do fabricante e a legislação local.']
  ],
  'A-SEG-03': [
    [TG, 'Revise os manuais do acelerador e dos sistemas auxiliares e determine quais testes de segurança do fabricante cabem ao serviço. Se forem feitos na manutenção preventiva, o físico confirma que foram feitos no ano. Leia avisos, boletins técnicos e notificações de segurança, que devem ser assinados e datados pelo físico médico responsável com a ação tomada.']
  ],
  'A-GAT-01': [
    [TG, 'Com um par de câmaras em profundidades diferentes (ex.: 10 e 20 cm) ou medida equivalente de PDP, compare a razão do feixe com gating com a do feixe sem gating (±2%), usando janelas de gating curtas (feixe ligando por pouco tempo).']
  ],
  'A-GAT-02': [
    [TG, 'Use um fantoma com movimento programável e filme ou detector para registrar quando o feixe liga e desliga. Compare os instantes de ativação com os esperados para a fase/deslocamento configurados (±100 ms).']
  ],
  'A-GAT-03': [
    [TG, 'Mova o substituto respiratório com padrão conhecido (fantoma programável) ou aplique estímulos conhecidos (ex.: sensor de pressão da cinta) e confirme que fase e deslocamento reportados pelo sistema correspondem ao movimento real (±100 ms).']
  ],
  'A-GAT-04': [
    [TG, 'Teste todos os interlocks do sistema de gating (perda de sinal, bloqueio da câmara, saída do paciente de QA da janela) e confirme que cada um impede a entrega do feixe.']
  ],
  'A-VMAT-01': [
    [TG, 'Mesmo método do PSQA mensal com planos de referência. O baseline de pass rate vem do comissionamento VMAT ou do anual anterior. Se o QA VMAT falhar com os demais testes do anual aprovados, repetir o teste de aceitação VMAT do fabricante pode restabelecer os resultados.']
  ],
  'A-VMAT-02': [
    [TG, 'Com o fantoma de QA, entregue o campo VMAT de teste e analise. Repita interrompendo o feixe durante a entrega e retome o tratamento. Compare o pass rate da entrega interrompida com o da contínua (±1%).']
  ]
};
