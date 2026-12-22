window.FORTITE = window.FORTITE || {};

(function (F) {
  F.net = {
    ws: null,
    connected: false,
    myId: null,
    room: '',
    handlers: {},

    on(type, fn) {
      this.handlers[type] = fn;
    },

    emit(type, payload) {
      const fn = this.handlers[type];
      if (fn) fn(payload);
    },

    connect(roomCode, name, skinId) {
      this.disconnect();
      const cleanRoom = (roomCode || 'PUBLIC').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16) || 'PUBLIC';
      this.room = cleanRoom;

      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs = new URLSearchParams({
        room: cleanRoom,
        name: (name || 'Player').slice(0, 16),
        skin: skinId || 'soldier'
      });
      const url = `${proto}//${location.host}/ws?${qs.toString()}`;

      let socket;
      try {
        socket = new WebSocket(url);
      } catch (err) {
        this.emit('status', { connected: false, text: 'OFFLINE (SOLO)' });
        return;
      }

      this.ws = socket;
      this.emit('status', { connected: false, text: 'CONNECTING...' });

      socket.addEventListener('open', () => {
        this.connected = true;
        this.emit('status', { connected: true, text: `ROOM: ${cleanRoom}` });
      });

      socket.addEventListener('message', (ev) => {
        if (typeof ev.data !== 'string') return;
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.type === 'welcome') {
          this.myId = msg.id;
        }
        this.emit(msg.type, msg);
      });

      socket.addEventListener('close', () => {
        const wasConnected = this.connected;
        this.connected = false;
        this.myId = null;
        this.ws = null;
        this.emit('status', {
          connected: false,
          text: wasConnected ? 'DISCONNECTED' : 'SOLO MODE (run cf deploy for online)'
        });
        this.emit('disconnected', {});
      });

      socket.addEventListener('error', () => {
        // close event follows automatically
      });
    },

    disconnect() {
      if (this.ws) {
        try { this.ws.close(); } catch (_) {}
        this.ws = null;
      }
      this.connected = false;
      this.myId = null;
    },

    send(obj) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(obj));
      }
    }
  };
})(window.FORTITE);
