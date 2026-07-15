const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// HTMLやCSSを配置するフォルダを指定
app.use(express.static(path.join(__dirname, 'public')));

// 部屋ごとのプレイヤーデータを管理するオブジェクト
// 構造: { 部屋ID: [ プレイヤー1, プレイヤー2, ... ] }
const rooms = {};

io.on('connection', (socket) => {
    console.log('ユーザーが接続しました:', socket.id);

    // プレイヤーが部屋に参加したときの処理
    socket.on('join-room', ({ roomId, playerName }) => {
        socket.join(roomId);

        // 部屋がまだなければ新規作成
        if (!rooms[roomId]) {
            rooms[roomId] = [];
        }

        // 最大10人まで
        if (rooms[roomId].length >= 10) {
            socket.emit('room-full', 'この部屋は満員です（最大10人）');
            return;
        }

        // 新しいプレイヤーを部屋に追加
        const newPlayer = {
            id: socket.id,
            name: playerName || `プレイヤー ${rooms[roomId].length + 1}`,
            cards: [] // ゲーム開始時に配る
        };
        rooms[roomId].push(newPlayer);

        // 部屋にいる全員に最新のプレイヤーリストを送信して画面を更新させる
        io.to(roomId).emit('update-players', rooms[roomId]);
    });

    // 切断時の処理
    socket.on('disconnect', () => {
        console.log('ユーザーが切断しました:', socket.id);
        // 全ての部屋から該当ユーザーを探して削除
        for (const roomId in rooms) {
            rooms[roomId] = rooms[roomId].filter(p => p.id !== socket.id);
            io.to(roomId).emit('update-players', rooms[roomId]);
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`サーバーが起動しました: http://localhost:${PORT}`);
});