'use strict';
const LANGS = ['en', 'fr', 'hu'];
const TEXT = {
  en: { name:'English', p1:'1 player', p2:'2 players', lang:'English', music:'Music', sound:'Sound', on:'on', off:'off',
    full:'Full screen', kid:'Little', normal:'Normal', kidInfo:'You can\'t lose', normalInfo:'Don\'t overflow!', back:'Back',
    score:'Score', best:'Best', next:'Next', join:'Press a button', joinTouch:'or tap here', start:'Start!', pause:'Pause',
    resume:'Continue', again:'Again', menu:'Menu', over:'Overflow!', record:'New record!', win:'Winner!', draw:'Draw!',
    time:'Time!', combo:'Combo', stone:'Stone!', player:'Player', saved:'Baaa!', pad:'Gamepad', keys:'Keys', touch:'Touch', who:'How do you play?', done:'You did it!' },
  fr: { name:'Français', p1:'1 joueur', p2:'2 joueurs', lang:'Français', music:'Musique', sound:'Sons', on:'oui', off:'non',
    full:'Plein écran', kid:'Petit', normal:'Normal', kidInfo:'Impossible de perdre', normalInfo:'Ne déborde pas !', back:'Retour',
    score:'Score', best:'Record', next:'Suivant', join:'Appuie !', joinTouch:'ou touche ici', start:'C\'est parti !', pause:'Pause',
    resume:'Continuer', again:'Encore', menu:'Menu', over:'Ça déborde !', record:'Nouveau record !', win:'Gagné !', draw:'Égalité !',
    time:'Fini !', combo:'Combo', stone:'Caillou !', player:'Joueur', saved:'Bêêê !', pad:'Manette', keys:'Clavier', touch:'Tactile', who:'Tu joues comment ?', done:'Bravo, réussi !' },
  hu: { name:'Magyar', p1:'1 játékos', p2:'2 játékos', lang:'Magyar', music:'Zene', sound:'Hangok', on:'be', off:'ki',
    full:'Teljes kép', kid:'Kicsi', normal:'Normál', kidInfo:'Nem lehet veszíteni', normalInfo:'Ne csorduljon túl!', back:'Vissza',
    score:'Pont', best:'Rekord', next:'Jön', join:'Nyomj gombot!', joinTouch:'vagy érintsd meg', start:'Indulás!', pause:'Szünet',
    resume:'Tovább', again:'Újra', menu:'Menü', over:'Túlcsordult!', record:'Új rekord!', win:'Győztes!', draw:'Döntetlen!',
    time:'Lejárt az idő!', combo:'Kombó', stone:'Kavics!', player:'Játékos', saved:'Beee!', pad:'Kontroller', keys:'Billentyű', touch:'Érintés', who:'Hogyan játszol?', done:'Végigvitted!' },
};
const store = {
  get(k, d) { try { const v = localStorage.getItem('fruitcrumble.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fruitcrumble.' + k, JSON.stringify(v)); } catch (e) {} },
};
let lang = store.get('lang', null);
const T = k => (TEXT[lang] || TEXT.en)[k] || k;
