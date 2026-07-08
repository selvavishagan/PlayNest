// ===============================
// YOUTUBE PLAYER
// ===============================

function playVideo(urlValue = null, options = {}){

let inputValue = typeof urlValue === "string" && urlValue.trim() ? urlValue : document.getElementById("url").value;

let id="";

if(!inputValue){
alert("Please enter a valid YouTube URL");
return;
}

if(/^[A-Za-z0-9_-]{11}$/.test(inputValue.trim())){
	id=inputValue.trim();
}
else if(inputValue.includes("watch?v=")){
	id=inputValue.split("watch?v=")[1].split("&")[0];
}

else if(inputValue.includes("youtu.be/")){
	id=inputValue.split("youtu.be/")[1].split("?")[0];
}

else if(inputValue.includes("youtube.com/shorts/")){
	id=inputValue.split("shorts/")[1].split("?")[0];
}

else{
alert("Please enter a valid YouTube URL");
return;
}

const player=document.getElementById("player");

if(player){
	// create a YT player container so we can listen for events
	player.innerHTML = `
	<div class="player-shell">
	  <div class="player-loading">Loading video...</div>
	  <div id="ytplayer"></div>
	</div>
	`;

	// ensure YT API is loaded, then create or load the player
	currentVideoId = id;
	if(document.getElementById("url")) document.getElementById("url").value = inputValue;
	if(window.YT && YT.Player){
		createYTPlayer(id, options);
	} else if(!window._ytApiLoading){
		window._ytApiLoading = true;
		const tag = document.createElement('script');
		tag.src = "https://www.youtube.com/iframe_api";
		const firstScriptTag = document.getElementsByTagName('script')[0];
		firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
		// global callback when API ready
		window.onYouTubeIframeAPIReady = function(){
			createYTPlayer(currentVideoId, options);
		}
	} else {
		// API loading in progress; create when ready via callback
		window.onYouTubeIframeAPIReady = function(){
			createYTPlayer(currentVideoId, options);
		}
	}
}

}

// ===============================
// GREETING
// ===============================

const greeting=document.getElementById("greeting");

if(greeting){
const hour=new Date().getHours();

if(hour < 12){
greeting.textContent="Good Morning! Welcome to Mini YouTube.";
}
else if(hour < 18){
greeting.textContent="Good Afternoon! Welcome to Mini YouTube.";
}
else{
greeting.textContent="Good Evening! Welcome to Mini YouTube.";
}
}

// ===============================
// DARK / LIGHT MODE
// ===============================

const themeBtn=document.getElementById("themeBtn");

if(themeBtn){

themeBtn.onclick=function(){

document.body.classList.toggle("light");

if(document.body.classList.contains("light")){

themeBtn.innerHTML="☀️";

localStorage.setItem("theme","light");

}

else{

themeBtn.innerHTML="🌙";

localStorage.setItem("theme","dark");

}

}

}

// ===============================
// USER PROFILE STORAGE HELPERS
// ===============================

function getStoredUsers(){
	try{
		const users = JSON.parse(localStorage.getItem('users') || '[]');
		return Array.isArray(users) ? users : [];
	}catch(e){
		return [];
	}
}

function saveCurrentUser(user){
	if(!user) return;
	localStorage.setItem('user', JSON.stringify(user));
	const email = (user.email || localStorage.getItem('currentUserEmail') || '').toLowerCase();
	if(email){
		localStorage.setItem('currentUserEmail', email);
		const users = getStoredUsers();
		const index = users.findIndex(u => (u.email || '').toLowerCase() === email);
		if(index >= 0){
			users[index] = { ...users[index], ...user, email: user.email || users[index].email };
		} else {
			users.push(user);
		}
		localStorage.setItem('users', JSON.stringify(users));
	}
}

function getCurrentUser(){
	try{
		const userJson = localStorage.getItem('user');
		if(userJson){
			const parsed = JSON.parse(userJson);
			if(parsed && typeof parsed === 'object') return parsed;
		}
	}catch(e){}
	const email = (localStorage.getItem('currentUserEmail') || '').toLowerCase();
	if(!email) return null;
	const users = getStoredUsers();
	return users.find(u => (u.email || '').toLowerCase() === email) || null;
}

// ===============================
// DASHBOARD - populate user stats
// ===============================

function formatWatchTime(minutes){
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	return (h>0? h+"h ": "") + (m>0? m+"m": (h>0? "": "0m"));
}

function computeLevel(watchMinutes){
	if(watchMinutes >= 600) return "Gold Viewer";
	if(watchMinutes >= 180) return "Silver Viewer";
	return "Bronze Viewer";
}

function animateNumber(from, to, duration, onUpdate, onComplete){
	const start = performance.now();
	function tick(now){
		const t = Math.min(1, (now - start) / duration);
		const value = Math.floor(from + (to - from) * t);
		onUpdate(value);
		if(t < 1) requestAnimationFrame(tick);
		else if(onComplete) onComplete();
	}
	requestAnimationFrame(tick);
}

function populateDashboard(){
	let user = getCurrentUser();
	if(!user) return;

	// default properties
	const watched = user.watchedCount || user.videosWatched || 0;
	const favorites = user.favoritesCount || user.favorites || 0;
	const watchMinutes = user.watchMinutes || user.watchTimeMinutes || 0;

	const welcomeSmall = document.getElementById("welcomeUserSmall");
	if(welcomeSmall && user.name) welcomeSmall.textContent = "👋 Welcome, " + user.name;

	// avatar
	const avatar = document.getElementById('userAvatar');
	if(avatar){
		avatar.src = user.avatar || avatar.src || 'https://www.gravatar.com/avatar/?d=mp&s=80';
	}

	const elWatched = document.getElementById("statsWatched");
	const elFav = document.getElementById("statsFavorites");
	const elTime = document.getElementById("statsWatchTime");
	const elLevel = document.getElementById("statsLevel");

	// animate numeric changes
	if(elWatched){
		const prev = parseInt(elWatched.textContent) || 0;
		animateNumber(prev, watched, 600, v => elWatched.textContent = v);
	}
	if(elFav){
		const prev = parseInt(elFav.textContent) || 0;
		animateNumber(prev, favorites, 600, v => elFav.textContent = v);
	}
	if(elTime){
		const prevMinutes = parseInt(elTime.getAttribute('data-mins')) || 0;
		animateNumber(prevMinutes, watchMinutes, 800, v => elTime.textContent = formatWatchTime(v));
		if(elTime) elTime.setAttribute('data-mins', watchMinutes);
	}
	if(elLevel) elLevel.textContent = computeLevel(watchMinutes);
}

window.addEventListener('load', function(){
	populateDashboard();
	initWatchTogether();
});

// ===============================
// Increment stats when a video is played and persist to localStorage
// ===============================

function incrementStatsOnPlay(){
	let user = getCurrentUser();
	if(!user) return;

	user.watchedCount = (user.watchedCount || user.videosWatched || 0) + 1;
	// add approximate watch time (in minutes)
	user.watchMinutes = (user.watchMinutes || user.watchTimeMinutes || 0) + 5;

	saveCurrentUser(user);
	populateDashboard();
}

// Called when a video finishes to persist accurate stats
function incrementStatsOnFinish(watchSeconds){
	const mins = Math.max(1, Math.round((watchSeconds||0)/60));
	let user = getCurrentUser();
	if(!user) return;

	user.watchedCount = (user.watchedCount || user.videosWatched || 0) + 1;
	user.watchMinutes = (user.watchMinutes || user.watchTimeMinutes || 0) + mins;

	saveCurrentUser(user);
	populateDashboard();
}

// YT player helpers
let ytPlayer = null;
let currentVideoId = null;
let watchTogetherRoom = null;
let watchTogetherChannel = null;
let watchTogetherSocket = null;
let watchTogetherSessionId = null;
let watchTogetherSyncing = false;
let pendingWatchTogetherSync = null;

function generateWatchRoomId(){
	if(window.crypto && crypto.randomUUID){
		return 'room-' + crypto.randomUUID().slice(0,8);
	}
	return 'room-' + Math.random().toString(36).slice(2,10);
}

function getWatchRoomFromUrl(){
	const params = new URLSearchParams(window.location.search);
	return params.get('room');
}

function connectWatchTogetherSocket(){
	if(!window.io || watchTogetherSocket) return watchTogetherSocket;
	watchTogetherSocket = window.io();
	watchTogetherSocket.on('connect', function(){
		if(watchTogetherRoom){
			watchTogetherSocket.emit('watch-room-join', { room: watchTogetherRoom });
		}
	});
	watchTogetherSocket.on('watch-sync', function(payload){
		syncWatchTogetherState(payload);
	});
	watchTogetherSocket.on('watch-room-joined', function(){
		updateWatchTogetherStatus();
		setTimeout(function(){
			broadcastCurrentWatchRoomState();
		}, 400);
	});
	watchTogetherSocket.on('connect_error', function(){
		const roomNotice = document.getElementById('roomNotice');
		if(roomNotice){ roomNotice.textContent = 'Room server is temporarily unavailable. Please try again in a moment.'; }
	});
	return watchTogetherSocket;
}

function broadcastCurrentWatchRoomState(){
	if(!watchTogetherRoom || !watchTogetherSocket || !watchTogetherSocket.connected) return;
	if(!currentVideoId) return;
	const payload = {
		type: 'sync',
		room: watchTogetherRoom,
		sender: watchTogetherSessionId,
		videoId: currentVideoId,
		action: 'room-state',
		state: ytPlayer && typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : YT.PlayerState.PLAYING,
		time: ytPlayer && typeof ytPlayer.getCurrentTime === 'function' ? ytPlayer.getCurrentTime() : 0,
		ts: Date.now()
	};
	watchTogetherSocket.emit('watch-sync', payload);
}

function updateWatchTogetherStatus(){
	const roomStatus = document.getElementById('roomStatus');
	const roomNotice = document.getElementById('roomNotice');
	if(roomStatus){
		roomStatus.textContent = watchTogetherRoom ? 'Room: ' + watchTogetherRoom : 'Room: ready';
	}
	if(roomNotice && watchTogetherRoom){
		roomNotice.textContent = 'Use this room code or link with another user profile to join the same live session.';
	}
}

function broadcastWatchTogetherState(action){
	if(watchTogetherSyncing) return;
	if(!watchTogetherRoom) return;
	if(!ytPlayer || typeof ytPlayer.getPlayerState !== 'function') return;
	const payload = {
		type: 'sync',
		room: watchTogetherRoom,
		sender: watchTogetherSessionId,
		videoId: currentVideoId,
		action: action,
		state: ytPlayer.getPlayerState(),
		time: ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() : 0,
		ts: Date.now()
	};
	if(watchTogetherSocket && watchTogetherSocket.connected){
		watchTogetherSocket.emit('watch-sync', payload);
		return;
	}
	if(watchTogetherChannel){
		watchTogetherChannel.postMessage(payload);
	}
}

function applyWatchTogetherSync(payload){
	if(!payload || !ytPlayer || typeof ytPlayer.seekTo !== 'function') return;
	watchTogetherSyncing = true;
	if(typeof payload.time === 'number'){
		ytPlayer.seekTo(payload.time, true);
	}
	if(payload.state === YT.PlayerState.PLAYING){
		ytPlayer.playVideo();
	}
	else if(payload.state === YT.PlayerState.PAUSED){
		ytPlayer.pauseVideo();
	}
	setTimeout(() => {
		watchTogetherSyncing = false;
	}, 700);
}

function syncWatchTogetherState(payload){
	if(!payload || payload.room !== watchTogetherRoom || payload.sender === watchTogetherSessionId) return;
	pendingWatchTogetherSync = payload;
	if(payload.videoId && payload.videoId !== currentVideoId){
		const urlField = document.getElementById('url');
		if(urlField){ urlField.value = 'https://www.youtube.com/watch?v=' + payload.videoId; }
		playVideo(payload.videoId, { suppressSync: true });
		return;
	}
	if(ytPlayer){
		applyWatchTogetherSync(payload);
	}
}

function initWatchTogether(){
	const roomFromUrl = getWatchRoomFromUrl();
	const savedRoom = localStorage.getItem('playnestWatchRoom');
	watchTogetherRoom = roomFromUrl || savedRoom || generateWatchRoomId();
	localStorage.setItem('playnestWatchRoom', watchTogetherRoom);
	if(!roomFromUrl){
		const url = new URL(window.location.href);
		url.searchParams.set('room', watchTogetherRoom);
		window.history.replaceState({}, '', url.toString());
	}
	if(watchTogetherChannel){
		watchTogetherChannel.close();
	}
	watchTogetherSessionId = 'session-' + Math.random().toString(36).slice(2,10);
	watchTogetherChannel = new BroadcastChannel('playnest-watch-' + watchTogetherRoom);
	watchTogetherChannel.onmessage = function(event){
		if(event.data && event.data.type === 'sync'){
			syncWatchTogetherState(event.data);
		}
	};
	connectWatchTogetherSocket();
	if(watchTogetherSocket && typeof watchTogetherSocket.emit === 'function'){
		watchTogetherSocket.emit('watch-room-join', { room: watchTogetherRoom });
		setTimeout(function(){ broadcastCurrentWatchRoomState(); }, 500);
	}
	updateWatchTogetherStatus();
	const roomInput = document.getElementById('roomInput');
	if(roomInput){ roomInput.value = watchTogetherRoom; }
	broadcastWatchTogetherState('joined');
}

function createOrJoinRoom(){
	const roomInput = document.getElementById('roomInput');
	const chosenRoom = roomInput ? roomInput.value.trim() : '';
	if(chosenRoom){
		watchTogetherRoom = chosenRoom;
		localStorage.setItem('playnestWatchRoom', watchTogetherRoom);
		const url = new URL(window.location.href);
		url.searchParams.set('room', watchTogetherRoom);
		window.history.replaceState({}, '', url.toString());
	}
	initWatchTogether();
	updateWatchTogetherStatus();
	if(document.getElementById('roomNotice')){
		document.getElementById('roomNotice').textContent = 'Room ready. Share this code or link with another user.';
	}
}

function joinRoomByCode(){
	const joinCodeInput = document.getElementById('joinCodeInput');
	const code = joinCodeInput ? joinCodeInput.value.trim() : '';
	if(!code){
		if(document.getElementById('roomNotice')) document.getElementById('roomNotice').textContent = 'Please enter a room code first.';
		return;
	}
	watchTogetherRoom = code;
	localStorage.setItem('playnestWatchRoom', watchTogetherRoom);
	const url = new URL(window.location.href);
	url.searchParams.set('room', watchTogetherRoom);
	window.history.replaceState({}, '', url.toString());
	initWatchTogether();
	updateWatchTogetherStatus();
	if(document.getElementById('roomNotice')) document.getElementById('roomNotice').textContent = 'Joined room ' + watchTogetherRoom + '. Now play a video to sync.';
}

function copyWatchTogetherLink(){
	const link = window.location.href;
	if(navigator.clipboard){
		navigator.clipboard.writeText(link).then(function(){
			const notice = document.getElementById('roomNotice');
			if(notice) notice.textContent = 'Room link copied!';
		});
	}
}

function createYTPlayer(videoId, options = {}){
	if(ytPlayer){
		try{ ytPlayer.loadVideoById(videoId); }
		catch(e){ ytPlayer.cueVideoById(videoId); }
		if(!options.suppressSync && pendingWatchTogetherSync){
			applyWatchTogetherSync(pendingWatchTogetherSync);
		}
		return;
	}
	ytPlayer = new YT.Player('ytplayer', {
		videoId: videoId,
		playerVars: { autoplay: 1, rel:0, modestbranding:1, enablejsapi:1 },
		events: {
			'onReady': function(e){
				const loading = document.querySelector('.player-loading');
				if(loading) loading.style.display='none';
				e.target.playVideo();
				if(pendingWatchTogetherSync){
					applyWatchTogetherSync(pendingWatchTogetherSync);
				}
				if(!options.suppressSync){
					broadcastWatchTogetherState('ready');
				}
			},
			'onStateChange': function(e){
				// 0 = ended
				if(e.data === YT.PlayerState.ENDED){
					const duration = Math.round(ytPlayer.getDuration());
					incrementStatsOnFinish(duration);
				}
				if(!watchTogetherSyncing && (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED)){
					broadcastWatchTogetherState('state');
				}
			}
		}
	});
}

if(localStorage.getItem("theme")=="light"){

document.body.classList.add("light");

if(themeBtn)
themeBtn.innerHTML="☀️";

}

// ===============================
// INTERNET STATUS
// ===============================

const status=document.getElementById("internetStatus");

function updateInternetStatus(){

if(!status) return;

if(navigator.onLine){

status.innerHTML="🟢 Online";

status.style.color="#00ff66";

}

else{

status.innerHTML="🔴 Offline";

status.style.color="#ff4444";

}

}

updateInternetStatus();

window.addEventListener("online",updateInternetStatus);

window.addEventListener("offline",updateInternetStatus);

// ===============================
// MUSIC MODE
// ===============================

const musicBtn=document.getElementById("musicBtn");

const music=new Audio("https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3");

music.loop=true;

if(musicBtn){

musicBtn.onclick=function(){

document.body.classList.toggle("music-mode");

if(document.body.classList.contains("music-mode")){

music.play();

musicBtn.innerHTML="🎧 Music On";

}

else{

music.pause();

music.currentTime=0;

musicBtn.innerHTML="🎵 Music";

}

}

}