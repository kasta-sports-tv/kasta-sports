// Kasta Sports player: РІРёРґРµРѕ (hls), С‚РѕРєРµРЅ РїРѕС‚РѕРєР°, РєРЅРѕРїРєРё, СЃС‡С‘С‚С‡РёРє Р·СЂРёС‚РµР»РµР№, Р±Р°РЅРЅРµСЂРЅР°СЏ СЂРµРєР»Р°РјР°, СЃС‚РѕСЂРѕР¶ Р·Р°РІРёСЃР°РЅРёСЏ.
// РџР°СЂР°РјРµС‚СЂС‹ РѕС‚ PHP: window.PLAYER_CFG (СЃРј. index.php).
(function(){
	// РїР°СЂР°РјРµС‚СЂС‹ РѕС‚ PHP РїСЂРёС…РѕРґСЏС‚ РёР· index.php (window.PLAYER_CFG)
	const CFG = window.PLAYER_CFG || {};
	const video    = document.getElementById('video');
	const wrap     = document.getElementById('wrap');

	// Disable the browser's long-press context menu only inside the player.
	wrap.addEventListener('contextmenu', function(event) {
		e.preventDefault();
	}, true);
	// Catch long-press context menus directly on the video element as well.
	video.addEventListener('contextmenu', function(event) {
		e.preventDefault();
		e.stopImmediatePropagation();
	}, true);
	wrap.addEventListener('selectstart', function(event) {
		event.preventDefault();
	}, true);
	const spinner  = document.getElementById('spinner');
	const bigPlay  = document.getElementById('big-play');
	const btnPlay  = document.getElementById('btn-play');
	const icoPl    = document.getElementById('ico-play');
	const icoPa    = document.getElementById('ico-pause');
	const btnMute  = document.getElementById('btn-mute');
	const icoVol   = document.getElementById('ico-vol');
	const icoMut   = document.getElementById('ico-mute');
	const volSlider= document.getElementById('vol-slider');
	const btnFS    = document.getElementById('btn-fs');
	const icoFS    = document.getElementById('ico-fs');
	const icoEFS   = document.getElementById('ico-exitfs');
	const btnPip   = document.getElementById('btn-pip');
	const btnSettings = document.getElementById('btn-settings');
	const settingsQualityBadge = document.createElement('span');
	settingsQualityBadge.className = 'settings-quality-badge';
	settingsQualityBadge.textContent = 'SD';
	if (btnSettings) btnSettings.appendChild(settingsQualityBadge);
	const settingsMenu = document.getElementById('settings-menu');
	const qualityOptions = document.getElementById('quality-options');
	const audioOptions = document.getElementById('audio-options');
	const qualitySection = document.getElementById('quality-section');
	const audioSection = document.getElementById('audio-section');
 	const errEl    = document.getElementById('error');
	const liveBadge= document.getElementById('live-badge');
	function setLiveLoading(loading) {
		if (!liveBadge) return;
		const active = !video.paused && !video.ended && !unavailable;
		liveBadge.classList.toggle('active', active);
		liveBadge.classList.toggle('loading', !!loading && active);
	}
	const reconn   = document.getElementById('reconn');
	const retryBtn = document.getElementById('err-retry');

	const STREAM_LINK = CFG.streamLink;
	let SRC = "";
	const NATIVE = !(window.Hls && Hls.isSupported()) && !!document.createElement('video').canPlayType('application/vnd.apple.mpegurl');
	let hideTimer = null;
	let hls = null;
	let actualLevelIndex = -1;
	let manualLevelIndex = -1;
	let failCount = 0;
	let manifestTimer = null;
	let hasPlayed = false;
	let userRequestedPlay = false;
	let unavailable = false;
	let retryTimer = null;
	let lastMediaRec = 0;
	// СЃРІСЏР·РєР° РјРµР¶РґСѓ СЃС‚РѕСЂРѕР¶РµРј РїРѕС‚РѕРєР° Рё Р±Р°РЅРЅРµСЂРЅРѕР№ СЂРµРєР»Р°РјРѕР№: РµСЃР»Рё РїРѕС‚РѕРє Р·Р°РІРёСЃ, СЂРµРєР»Р°РјР° РјРіРЅРѕРІРµРЅРЅРѕ СѓР±РёСЂР°РµС‚СЃСЏ
	const TV_MODE = /[?&]tv=1/.test(location.search);   // РўР’: РјР°Р»Рѕ РїР°РјСЏС‚Рё вЂ” Р±СѓС„РµСЂ РїРѕРјРµРЅСЊС€Рµ
	function safePlay() { const p = video.play(); return (p && p.then) ? p : Promise.resolve(); }

	spinner.classList.add('visible');

	function closeSettings() {
		if (settingsMenu) settingsMenu.classList.remove('open');
		if (btnSettings) btnSettings.setAttribute('aria-expanded', 'false');
	}

	function makeSettingOption(container, label, selected, action, qualityTag, secondarySelected, metadata) {
		const button = document.createElement('button');
		button.type = 'button';
		button.className = 'settings-option' + ((selected || secondarySelected) ? ' selected' : '');
		const labelNode = document.createElement('span');
		labelNode.className = 'settings-option-label';
		labelNode.textContent = label;
		button.appendChild(labelNode);
		if (metadata) {
			const metaNode = document.createElement('span');
			metaNode.className = 'settings-option-meta';
			metaNode.textContent = metadata;
			button.appendChild(metaNode);
		}
		if (qualityTag) {
			const tag = document.createElement('span');
			tag.className = 'settings-option-tag quality-' + qualityTag.toLowerCase();
			tag.style.color = (qualityTag === 'FHD' || qualityTag === 'HD') ? '#e5232b' : 'rgba(255,255,255,.72)';
			tag.textContent = qualityTag;
			button.appendChild(tag);
		}
		const checkNode = document.createElement('span');
		checkNode.className = 'settings-option-check';
		checkNode.textContent = '✓';
		checkNode.setAttribute('aria-hidden', 'true');
		button.appendChild(checkNode);
		button.addEventListener('click', action);
		container.appendChild(button);
	}

	function qualityName(height) {
		if (height >= 2160) return 'UHD';
		if (height >= 1080) return 'FHD';
		if (height >= 720) return 'HD';
		return 'SD';
	}

	function updateQualityBadge() {
		if (!hls || !settingsQualityBadge) return;
		const index = actualLevelIndex >= 0 ? actualLevelIndex : hls.currentLevel;
		const level = index >= 0 && hls.levels ? hls.levels[index] : null;
		if (!level) return;
		settingsQualityBadge.textContent = qualityName(level.height || 0);
		settingsQualityBadge.title = (level.height ? level.height + 'p' : 'Поточна якість') + (hls.autoLevelEnabled ? ' · Auto' : '');
	}

	function refreshSettings() {
		if (!btnSettings || !settingsMenu || !hls) {
			if (btnSettings) btnSettings.style.display = 'none';
			return;
		}
		const levels = hls.levels || [];
		const tracks = hls.audioTracks || [];
		qualityOptions.replaceChildren();
		audioOptions.replaceChildren();

		qualitySection.hidden = levels.length < 2;
		audioSection.hidden = tracks.length < 2;
		btnSettings.style.display = (levels.length > 1 || tracks.length > 1) ? 'flex' : 'none';

		if (levels.length > 1) {
			const byHeight = new Map();
			levels.forEach((level, index) => {
				const key = level.height ? String(level.height) : 'bitrate-' + level.bitrate;
				const previous = byHeight.get(key);
				if (!previous || (level.bitrate || 0) > (previous.level.bitrate || 0)) {
					byHeight.set(key, { level, index });
				}
			});
			Array.from(byHeight.values()).sort((a,b) => (b.level.height || b.level.bitrate) - (a.level.height || a.level.bitrate)).forEach(item => {
				const level = item.level;
				const label = level.width && level.height
					? level.width + '×' + level.height
					: (level.height ? String(level.height) : Math.round((level.bitrate || 0) / 1000) + ' кбіт/с');
				const tag = level.height ? qualityName(level.height) : '';
				const frameRateValue = level.frameRate || (level.attrs && level.attrs['FRAME-RATE']);
				const frameRate = Number.parseFloat(frameRateValue);
				const bitrate = Number(level.averageBitrate || level.bitrate);
				const metadata = Number.isFinite(frameRate) && frameRate > 0
					? Math.round(frameRate) + ' FPS'
					: (bitrate > 0 ? (bitrate / 1000000).toFixed(1) + ' Mbps' : '');
				makeSettingOption(qualityOptions, label, manualLevelIndex === item.index, () => {
					manualLevelIndex = item.index;
					hls.currentLevel = item.index;
					refreshSettings();
				}, tag, hls.autoLevelEnabled && actualLevelIndex === item.index, metadata);
			});
			makeSettingOption(qualityOptions, 'Авто', hls.autoLevelEnabled, () => {
				manualLevelIndex = -1;
				hls.currentLevel = -1;
				refreshSettings();
			});
		}
		updateQualityBadge();

		if (tracks.length > 1) {
			tracks.forEach((track, index) => {
				const label = track.name || track.lang || ('Доріжка ' + (index + 1));
				makeSettingOption(audioOptions, label, hls.audioTrack === index, () => {
					hls.audioTrack = index;
					refreshSettings();
				});
			});
		}
	}

	if (btnSettings && settingsMenu) {
		btnSettings.addEventListener('click', e => {
			e.stopPropagation();
			const open = !settingsMenu.classList.contains('open');
			closeSettings();
			if (open) {
				settingsMenu.classList.add('open');
				btnSettings.setAttribute('aria-expanded', 'true');
			}
		});
		settingsMenu.addEventListener('click', e => e.stopPropagation());
		document.addEventListener('click', e => {
			if (!e.target.closest('#btn-settings, #settings-menu')) closeSettings();
		});
	}

	function showUI() {
		wrap.classList.add('ui-visible');
		wrap.classList.remove('hide-cursor');
		clearTimeout(hideTimer);
		if (!video.paused) {
			hideTimer = setTimeout(hideUI, 3000);
		}
	}

	function hideUI() {
		clearTimeout(hideTimer);
		wrap.classList.remove('ui-visible');
		if (!video.paused) wrap.classList.add('hide-cursor');
	}

	// РјРѕР±РёР»СЊРЅР°СЏ РІРµСЂСЃРёСЏ (РєР°Рє РІ YouTube): РµСЃР»Рё РєРЅРѕРїРѕРє РЅРµ РІРёРґРЅРѕ вЂ” РїРµСЂРІРѕРµ РєР°СЃР°РЅРёРµ С‚РѕР»СЊРєРѕ РїРѕРєР°Р·С‹РІР°РµС‚ РёС…, РїР°СѓР·Р°/play СЃСЂР°Р±Р°С‚С‹РІР°РµС‚ СЃРѕ СЃР»РµРґСѓСЋС‰РµРіРѕ
	let touchAt = 0, touchUiWasHidden = false;
	wrap.addEventListener('touchstart', () => {
		touchAt = Date.now();
		touchUiWasHidden = !wrap.classList.contains('ui-visible');   // Р·Р°РїРѕРјРёРЅР°РµРј РґРѕ showUI
	}, { passive: true });

	wrap.addEventListener('mousemove', showUI);
	wrap.addEventListener('touchstart', showUI, { passive: true });
	wrap.addEventListener('mouseleave', hideUI);
	video.addEventListener('play', showUI);

	function syncPlayState() {
		if (video.paused) {
			icoPl.style.display = '';
			icoPa.style.display = 'none';
			wrap.classList.add('paused');
			bigPlay.classList.add('visible');
		} else {
			icoPl.style.display = 'none';
			icoPa.style.display = '';
			wrap.classList.remove('paused');
			bigPlay.classList.remove('visible');
		}
	}

	function togglePlay() {
		if (video.paused) {
			userRequestedPlay = true;
			video.muted = false;
			video.volume = 1;
			syncMute();
			safePlay().catch(() => {});
		} else video.pause();
	}

	btnPlay.addEventListener('click', togglePlay);
	bigPlay.addEventListener('click', togglePlay);

	// РєР»РёРє РІ Р»СЋР±РѕРµ РјРµСЃС‚Рѕ РїР»РµРµСЂР° = РїР°СѓР·Р°/play (РєР°Рє РІ YouTube); РЅРµ С‚СЂРѕРіР°РµРј С‚РѕР»СЊРєРѕ РЅР°СЃС‚РѕСЏС‰РёРµ СЌР»РµРјРµРЅС‚С‹ СѓРїСЂР°РІР»РµРЅРёСЏ
	const UI_SKIP = 'button, a, input, #vol-slider-wrap, #error, #share';

	wrap.addEventListener('click', e => {
		// Будь-який клік/тап у звичайному режимі спочатку показує панель керування.
		showUI();
		if (e.target.closest(UI_SKIP) || e.target === bigPlay) return;
		if (touchUiWasHidden && Date.now() - touchAt < 800) { touchUiWasHidden = false; return; }   // С‚Р°С‡ РїСЂРё СЃРєСЂС‹С‚С‹С… РєРЅРѕРїРєР°С…: РѕРЅРё СѓР¶Рµ РїРѕРєР°Р·Р°РЅС‹, РїР°СѓР·Сѓ РЅРµ С‚СЂРѕРіР°РµРј
		togglePlay();
	});

	wrap.addEventListener('dblclick', e => {
		if (e.target.closest(UI_SKIP)) return;
		toggleFS();
	});

	video.addEventListener('play',  syncPlayState);
	video.addEventListener('pause', syncPlayState);

	volSlider.addEventListener('input', () => {
		video.volume = parseFloat(volSlider.value);
		video.muted = video.volume === 0;
		syncMute();
	});

	btnMute.addEventListener('click', () => {
		video.muted = !video.muted;
		if (!video.muted && video.volume === 0) { video.volume = 0.7; volSlider.value = 0.7; }
		syncMute();
	});

	function syncMute() {
		const m = video.muted || video.volume === 0;
		icoVol.style.display = m ? 'none' : '';
		icoMut.style.display = m ? '' : 'none';
		wrap.classList.toggle('is-muted', m);
		if (!m) volSlider.value = video.volume;
		else volSlider.value = 0;
		volSlider.style.setProperty('--v', volSlider.value);
	}

	// Р·РІСѓРє РјРµРЅСЏРµС‚СЃСЏ Рё РёР· РєРѕРґР° (СЂРµРєР»Р°РјР° СЃС‚Р°СЂС‚СѓРµС‚ Р±РµР· Р·РІСѓРєР°, РїРѕС‚РѕРј Р·РІСѓРє РІРѕР·РІСЂР°С‰Р°РµС‚СЃСЏ) вЂ” СЃРѕСЃС‚РѕСЏРЅРёРµ РєРЅРѕРїРєРё СЃР»РµРґРёС‚ Р·Р° СЃР°РјРёРј РІРёРґРµРѕ
	video.addEventListener('volumechange', syncMute);

	// СЃРµРЅСЃРѕСЂРЅРѕРµ СѓСЃС‚СЂРѕР№СЃС‚РІРѕ: Р·РІСѓРє РІСЃРµРіРґР° 100%, РґР°Р»СЊС€Рµ С‡РµР»РѕРІРµРє СЂРµРіСѓР»РёСЂСѓРµС‚ РєРЅРѕРїРєР°РјРё С‚РµР»РµС„РѕРЅР°
	if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
		wrap.classList.add('touch');
		video.muted = false;
		video.volume = 1;
	}
	syncMute();

	video.addEventListener('waiting', () => {
		if (!unavailable && !video.paused) {
			spinner.classList.add('visible');
			setLiveLoading(true);
		}
	});
	video.addEventListener('stalled', () => setLiveLoading(!video.paused));
	video.addEventListener('playing', () => {
		spinner.classList.remove('visible');
		setLiveLoading(false);
		hasPlayed = true; failCount = 0; unavailable = false;
		clearTimeout(retryTimer);
		errEl.style.display = 'none';
		reconn.style.display = 'none';
	});
	video.addEventListener('canplay', () => {
		spinner.classList.remove('visible');
		setLiveLoading(false);
	});
	video.addEventListener('error', () => setLiveLoading(false));
	video.addEventListener('pause', () => setLiveLoading(false));
	// СЃРїРёРЅРЅРµСЂ РїСЂРёРІСЏР·Р°РЅ Рє СЂРµР°Р»СЊРЅРѕРјСѓ РґРІРёР¶РµРЅРёСЋ РєР°РґСЂРѕРІ: РёРґС‘С‚ РІСЂРµРјСЏ вЂ” СЃРїРёРЅРЅРµСЂР° РЅРµС‚, С‡С‚Рѕ Р±С‹ РЅРё РїРёСЃР°Р»Р° СЃРµС‚СЊ
	let spinLastT = -1, spinAdvAt = 0;
	function isPlayingNow() { return !video.paused && !video.ended && video.readyState >= 3 && Date.now() - spinAdvAt < 1500; }
	video.addEventListener('timeupdate', () => {
		const t = video.currentTime;
		if (spinLastT >= 0 && t > spinLastT && !video.paused && !video.seeking && video.readyState >= 3) {
			spinAdvAt = Date.now();
			spinner.classList.remove('visible');
		}
		spinLastT = t;
	});
	setInterval(() => { if (isPlayingNow() && spinner.classList.contains('visible')) spinner.classList.remove('visible'); }, 500);
	video.addEventListener('pause', () => spinner.classList.remove('visible'));   // РїР°СѓР·Р° вЂ” РіСЂСѓР·РёС‚СЊ РЅРµС‡РµРіРѕ, СЃРїРёРЅРЅРµСЂ РЅРµ РЅСѓР¶РµРЅ

	btnFS.addEventListener('click', toggleFS);

	function lockLandscape() {
		try {
			if (!(window.matchMedia && matchMedia('(pointer: coarse)').matches)) return;
			const o = screen.orientation;
			if (o && o.lock) { const r = o.lock('landscape'); if (r && r.catch) r.catch(() => {}); }
		} catch(e) {}
	}

	function toggleFS() {
		if (!document.fullscreenElement) {
			const rf = wrap.requestFullscreen || wrap.webkitRequestFullscreen;
			if (rf) { const r = rf.call(wrap); if (r && r.then) r.then(lockLandscape, () => {}); else lockLandscape(); }
			else if (video.webkitEnterFullscreen) { try { video.webkitEnterFullscreen(); } catch(e) {} }
		} else {
			(document.exitFullscreen || document.webkitExitFullscreen).call(document);
		}
	}

	document.addEventListener('fullscreenchange', () => {
		const fs = !!document.fullscreenElement;
		if (!fs) { try { screen.orientation.unlock(); } catch(e) {} }
		icoFS.style.display  = fs ? 'none' : '';
		icoEFS.style.display = fs ? '' : 'none';
	});

	btnPip.addEventListener('click', () => {
		try {
			const r = document.pictureInPictureElement ? document.exitPictureInPicture() : video.requestPictureInPicture();
			if (r && r.catch) r.catch(() => {});
		} catch(e) {}
	});

	if (!document.pictureInPictureEnabled || !video.requestPictureInPicture) btnPip.style.display = 'none';

	document.addEventListener('keydown', e => {
		if (e.target.tagName === 'INPUT') return;
		switch(e.code) {
			case 'Space': case 'KeyK': e.preventDefault(); togglePlay(); break;
			case 'KeyF': toggleFS(); break;
			case 'KeyM': video.muted = !video.muted; syncMute(); break;
			case 'ArrowUp':   video.volume = Math.min(1, video.volume + 0.1); volSlider.value = video.volume; syncMute(); break;
			case 'ArrowDown': video.volume = Math.max(0, video.volume - 0.1); volSlider.value = video.volume; syncMute(); break;
		}
		showUI();
	});



	function failLimit() { return hasPlayed ? 8 : 3; }

	function showReconnecting() {
		setLiveLoading(false);
		unavailable = false;
		errEl.style.display = 'none';
		console.log('[PLAYER] ' + (hasPlayed ? 'РїРµСЂРµРїРѕРґРєР»СЋС‡РµРЅРёРµ' : 'РїРѕРґРєР»СЋС‡РµРЅРёРµ') + ', РїРѕРїС‹С‚РєР° ' + failCount);
		if (!isPlayingNow()) spinner.classList.add('visible');
	}

	function showUnavailable() {
		setLiveLoading(false);
		document.getElementById('err-title').textContent = 'Трансляція готується';
		document.getElementById('err-text').textContent = 'Спробуйте трохи пізніше. Посилання на трансляцію поки що відсутнє.';
		unavailable = true;
		spinner.classList.remove('visible');
		reconn.style.display = 'none';
		errEl.style.display = 'block';
	}

	function onFail(retryFn) {
		failCount++;
		clearTimeout(retryTimer);

		// Якщо URL заданий, вважаємо помилку тимчасовою та перепідключаємося без обмеження спроб.
		if (CFG.streamUrl && /^(https?):\/\//i.test(CFG.streamUrl)) {
			showReconnecting();
			const delay = Math.min(3000 + Math.max(0, failCount - 1) * 1000, 15000);
			retryTimer = setTimeout(retryFn, delay);
			return;
		}

		showUnavailable();
	}

	retryBtn.addEventListener('click', () => {
		clearTimeout(retryTimer);
		failCount = Math.max(0, failLimit() - 1);
		showReconnecting();
		initPlayer();
	});

	function initPlayer() {
		resetPlayerLogo();
		if (!unavailable) spinner.classList.add('visible');
		clearTimeout(retryTimer);
		if (!CFG.streamUrl || !(CFG.streamUrl.startsWith('https://') || CFG.streamUrl.startsWith('http://'))) {
			document.getElementById('err-title').textContent = 'Трансляція готується';
			document.getElementById('err-text').textContent = 'Спробуйте трохи пізніше. Посилання на трансляцію поки що відсутнє.';
			showUnavailable();
			return;
		}
		SRC = CFG.streamUrl;
		startPlayer();
	}

	// РЅР°С€ РїРѕС‚РѕРє вЂ” РІСЃРµРіРґР° РїСЂСЏРјРѕР№ СЌС„РёСЂ. РљРѕРіРґР° ffmpeg РЅР° СЃРµСЂРІРµСЂРµ РѕСЃС‚Р°РЅР°РІР»РёРІР°РµС‚СЃСЏ, РѕРЅ РїРёС€РµС‚ РІ РїР»РµР№Р»РёСЃС‚ В«РєРѕРЅРµС†В» (#EXT-X-ENDLIST),
	// Рё РїР»РµРµСЂ СЃС‡РёС‚Р°РµС‚ СЌС„РёСЂ Р·Р°РєРѕРЅС‡РµРЅРЅС‹Рј: РґРѕРёРіСЂС‹РІР°РµС‚ СЃС‚Р°СЂС‹Рµ СЃРµРіРјРµРЅС‚С‹ Рё РІСЃС‚Р°С‘С‚. РџРѕСЌС‚РѕРјСѓ РїСЂРё В«РєРѕРЅС†РµВ» РїРѕРґРєР»СЋС‡Р°РµРјСЃСЏ Р·Р°РЅРѕРІРѕ.
	let endedAt = 0;
	function ownLive() { return false; }
	function liveEnded() {
		if (!ownLive() || Date.now() - endedAt < 2000) return;
		endedAt = Date.now();
		console.warn('[PLAYER] СЃРµСЂРІРµСЂ РѕС‚РґР°Р» РєРѕРЅРµС† СЌС„РёСЂР° (ffmpeg РїРµСЂРµР·Р°РїСѓСЃРєР°РµС‚СЃСЏ), РїРµСЂРµРїРѕРґРєР»СЋС‡Р°СЋ');
		if (hls) { hls.destroy(); hls = null; }
		else { video.onerror = video.onstalled = video.onloadedmetadata = null; video.removeAttribute('src'); video.load(); }
		spinner.classList.add('visible');
		onFail(initPlayer);
	}
	video.addEventListener('ended', liveEnded);

	function startPlayer() {
		if (!unavailable) spinner.classList.add('visible');
		clearTimeout(manifestTimer);

		if (window.Hls && Hls.isSupported()) {
			if (hls) hls.destroy();

			hls = new Hls({
			  lowLatencyMode: false,
				  manifestLoadingMaxRetry: 3,
			  manifestLoadingRetryDelay: 1000,
			  levelLoadingMaxRetry: 3,
			  fragLoadingMaxRetry: 10,

			  maxBufferLength: TV_MODE ? 20 : 60,
			  maxMaxBufferLength: TV_MODE ? 30 : 120,
			  maxBufferSize: TV_MODE ? 20000000 : 60000000,
			  backBufferLength: TV_MODE ? 10 : 30,

			  liveSyncDurationCount: 10,
			  liveMaxLatencyDurationCount: 20,

			  liveDurationInfinity: false,
			  startLevel: -1,
			  capLevelToPlayerSize: false
			});

			hls.loadSource(SRC);
			hls.attachMedia(video);
			manifestTimer = setTimeout(() => {
				console.warn('[HLS] Timeout: manifest was not loaded');
				onFail(initPlayer);
			}, 15000);

			hls.on(Hls.Events.MANIFEST_PARSED, (e, data) => {
				clearTimeout(manifestTimer);
				const isLive = (hls.levels && hls.levels[0] && hls.levels[0].details && hls.levels[0].details.live) !== false;
				liveBadge.style.display = isLive ? 'inline-flex' : 'none';

				spinner.classList.remove('visible');
				syncPlayState();
				refreshSettings();
				if (userRequestedPlay) safePlay().catch(() => {});
			});

			hls.on(Hls.Events.LEVELS_UPDATED, refreshSettings);
			hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, refreshSettings);
			hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
				actualLevelIndex = data.level;
				refreshSettings();
			});
			hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, refreshSettings);

			hls.on(Hls.Events.LEVEL_LOADED, (e, data) => {
				if (data.details && data.details.live === false) liveEnded();
			});

			hls.on(Hls.Events.ERROR, (e, data) => {
				console.warn('[HLS]', data.type, data.details, data.fatal);
					if (!data.fatal) return;
					clearTimeout(manifestTimer);

				if (data.details === 'manifestLoadError' || data.details === 'levelLoadError') {
					onFail(initPlayer);
					return;
				}
				if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
					onFail(() => { if (hls) hls.startLoad(); });
				} else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
					// РѕРґРЅР° РїРѕРїС‹С‚РєР° РјСЏРіРєРѕРіРѕ РІРѕСЃСЃС‚Р°РЅРѕРІР»РµРЅРёСЏ; РµСЃР»Рё РѕС€РёР±РєР° РїРѕРІС‚РѕСЂРёР»Р°СЃСЊ РјРµРЅСЊС€Рµ С‡РµРј С‡РµСЂРµР· 5 СЃ вЂ” РїРѕР»РЅРѕРµ РїРµСЂРµРїРѕРґРєР»СЋС‡РµРЅРёРµ
					const now = Date.now();
					if (now - lastMediaRec < 5000) { lastMediaRec = 0; onFail(initPlayer); }
					else { lastMediaRec = now; hls.recoverMediaError(); }
				} else {
					onFail(initPlayer);
				}
			});

		} else if (video.canPlayType('application/vnd.apple.mpegurl')) {
			video.src = SRC;

			video.onloadedmetadata = () => {
				if (ownLive() && isFinite(video.duration)) { liveEnded(); return; }   // iPhone: Сѓ СЌС„РёСЂР° РґР»РёС‚РµР»СЊРЅРѕСЃС‚СЊ Р±РµСЃРєРѕРЅРµС‡РЅР°
				spinner.classList.remove('visible');
				syncPlayState();
				if (userRequestedPlay) safePlay().catch(() => {});
			};

			video.onerror = () => onFail(initPlayer);

			video.onstalled = () => {
				setTimeout(() => {
					video.src = SRC;
				}, 3000);
			};
		} else {
			document.getElementById('err-title').textContent = 'Відтворення поки недоступне';
			document.getElementById('err-text').textContent = 'Спробуйте оновити сторінку або повторити спробу пізніше.';
			showUnavailable();
		}
	}




	if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();

	// Persistent Kasta Sports logo. Keep it aligned to the visible video image,
	// not to the outer player box (our player is centered with black bars).
	const playerLogo = document.getElementById('player-logo');
	let logoFrameToken = 0;

	function resetPlayerLogo() {
		logoFrameToken++;
		if (playerLogo) playerLogo.classList.remove('visible');
	}

	function revealPlayerLogoOnFrame() {
		if (!playerLogo || playerLogo.classList.contains('visible')) return;
		// loadeddata means the first frame is already available, even while paused.
		if (video.readyState >= 2) {
			logoFrameToken++;
			playerLogo.classList.add('visible');
			return;
		}
		const token = ++logoFrameToken;
		if (typeof video.requestVideoFrameCallback === 'function') {
			video.requestVideoFrameCallback(() => {
				if (token === logoFrameToken && video.readyState >= 2) {
					playerLogo.classList.add('visible');
				}
			});
		} else {
			requestAnimationFrame(() => requestAnimationFrame(() => {
				if (token === logoFrameToken && video.readyState >= 2) playerLogo.classList.add('visible');
			}));
		}
	}

	video.addEventListener('loadeddata', revealPlayerLogoOnFrame);
	video.addEventListener('playing', revealPlayerLogoOnFrame);

	function positionPlayerLogo() {
		if (!playerLogo || !wrap) return;

		const width = wrap.clientWidth;
		const height = wrap.clientHeight;
		if (!width || !height) return;

		const fullscreen = document.fullscreenElement === wrap ||
			document.webkitFullscreenElement === wrap;
		const mobileLandscapeFullscreen = fullscreen && width <= 900 && width > height;
		const portraitMobileFullscreen = fullscreen && width <= 600 && height > width;

		if (portraitMobileFullscreen) {
			// Same dedicated portrait-fullscreen values as example.html:
			// top: calc(1.2% + 34.74%), right: 2.19%, width: 21.9%.
			playerLogo.style.top = (height * 0.3594) + 'px';
			playerLogo.style.right = (width * 0.0219) + 'px';
			playerLogo.style.width = (width * 0.219) + 'px';
			playerLogo.classList.add('fullscreen-mobile-portrait');
			return;
		}

		playerLogo.classList.remove('fullscreen-mobile-portrait');

		const sourceWidth = video.videoWidth || 16;
		const sourceHeight = video.videoHeight || 9;
		const scale = Math.min(width / sourceWidth, height / sourceHeight);
		const videoWidth = sourceWidth * scale;
		const videoHeight = sourceHeight * scale;
		const videoLeft = (width - videoWidth) / 2;
		const videoTop = (height - videoHeight) / 2;

		// example.html desktop/default: 22% width, 1.2% top, 2.2% right.
		// Mobile landscape: 20% width and 9% right.
		const logoWidth = videoWidth * (mobileLandscapeFullscreen ? 0.20 : 0.22);
		const rightOffset = videoWidth * (mobileLandscapeFullscreen ? 0.02 : 0.022);
		const topOffset = videoHeight * 0.012;

		playerLogo.style.width = logoWidth + 'px';
		playerLogo.style.top = (videoTop + topOffset) + 'px';
		playerLogo.style.right = (width - videoLeft - videoWidth + rightOffset) + 'px';
	}

	let logoResizeObserver = null;
	if (playerLogo) {
		positionPlayerLogo();
		if (window.ResizeObserver) {
			logoResizeObserver = new ResizeObserver(positionPlayerLogo);
			logoResizeObserver.observe(wrap);
			logoResizeObserver.observe(video);
		}
		video.addEventListener('loadedmetadata', positionPlayerLogo);
		video.addEventListener('resize', positionPlayerLogo);
		window.addEventListener('resize', positionPlayerLogo, { passive: true });
		window.addEventListener('orientationchange', () => setTimeout(positionPlayerLogo, 100));
		document.addEventListener('fullscreenchange', () => requestAnimationFrame(positionPlayerLogo));
		document.addEventListener('webkitfullscreenchange', () => requestAnimationFrame(positionPlayerLogo));
	}

	initPlayer();
})();
