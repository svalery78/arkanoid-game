class ArkanoidGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // Игровые переменные
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameRunning = false;
        this.gamePaused = false;
        this.ballLaunched = false;
        
        // Платформа
        this.paddle = {
            width: 100,
            height: 15,
            x: this.width / 2 - 50,
            y: this.height - 30,
            speed: 8,
            dx: 0
        };
        
        // Мяч
        this.ball = {
            x: this.width / 2,
            y: this.height - 50,
            radius: 8,
            dx: 0,
            dy: 0,
            speed: 5,
            baseSpeed: 5
        };
        
        // Блоки
        this.blocks = [];
        this.blockRows = 5;
        this.blockCols = 10;
        this.blockWidth = 70;
        this.blockHeight = 25;
        this.blockPadding = 5;
        this.blockOffsetTop = 80;
        this.blockOffsetLeft = 35;
        
        // Эффекты
        this.particles = [];
        this.powerUps = [];
        
        // Управление
        this.keys = {};
        
        this.init();
    }
    
    init() {
        this.createBlocks();
        this.setupEventListeners();
        this.updateUI();
        this.gameLoop();
    }
    
    createBlocks() {
        this.blocks = [];
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57'];
        
        // Увеличиваем количество блоков с каждым уровнем
        const extraRows = Math.floor((this.level - 1) / 2);
        const currentBlockRows = Math.min(this.blockRows + extraRows, 8);
        
        for (let row = 0; row < currentBlockRows; row++) {
            for (let col = 0; col < this.blockCols; col++) {
                // Увеличиваем здоровье блоков с каждым уровнем
                const health = Math.min(1 + Math.floor((this.level - 1) / 3), 3);
                
                this.blocks.push({
                    x: col * (this.blockWidth + this.blockPadding) + this.blockOffsetLeft,
                    y: row * (this.blockHeight + this.blockPadding) + this.blockOffsetTop,
                    width: this.blockWidth,
                    height: this.blockHeight,
                    color: colors[row % colors.length],
                    visible: true,
                    health: health
                });
            }
        }
    }
    
    setupEventListeners() {
        // Клавиатура
        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            
            if (e.key === ' ' && !this.ballLaunched && this.gameRunning) {
                this.launchBall();
            }
            
            if (e.key === 'p' || e.key === 'P') {
                this.togglePause();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
        
        // Кнопки
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restartGame();
        });
        
        document.getElementById('playAgainBtn').addEventListener('click', () => {
            this.restartGame();
        });
        
        document.getElementById('nextLevelBtn').addEventListener('click', () => {
            this.nextLevel();
        });
    }
    
    startGame() {
        this.gameRunning = true;
        this.gamePaused = false;
        this.ballLaunched = false;
        this.resetBall();
        document.getElementById('startBtn').disabled = true;
    }
    
    togglePause() {
        if (this.gameRunning) {
            this.gamePaused = !this.gamePaused;
            document.getElementById('pauseBtn').textContent = this.gamePaused ? 'Продолжить' : 'Пауза';
        }
    }
    
    restartGame() {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameRunning = false;
        this.gamePaused = false;
        this.ballLaunched = false;
        this.particles = [];
        this.powerUps = [];
        this.ball.speed = this.ball.baseSpeed;
        this.createBlocks();
        this.resetBall();
        this.updateUI();
        document.getElementById('startBtn').disabled = false;
        document.getElementById('pauseBtn').textContent = 'Пауза';
        this.hideModals();
    }
    
    nextLevel() {
        this.level++;
        this.gameRunning = true;
        this.gamePaused = false;
        this.ballLaunched = false;
        this.particles = [];
        this.powerUps = [];
        
        // Увеличиваем скорость мяча с каждым уровнем
        this.ball.speed = this.ball.baseSpeed + Math.floor((this.level - 1) / 2);
        
        this.createBlocks();
        this.resetBall();
        this.updateUI();
        this.hideModals();
        document.getElementById('startBtn').disabled = true;
        document.getElementById('pauseBtn').textContent = 'Пауза';
    }
    
    launchBall() {
        if (!this.ballLaunched) {
            this.ballLaunched = true;
            this.ball.dx = (Math.random() - 0.5) * 2;
            this.ball.dy = -this.ball.speed;
        }
    }
    
    resetBall() {
        this.ball.x = this.paddle.x + this.paddle.width / 2;
        this.ball.y = this.paddle.y - this.ball.radius;
        this.ball.dx = 0;
        this.ball.dy = 0;
        this.ballLaunched = false;
    }
    
    update() {
        if (!this.gameRunning || this.gamePaused) return;
        
        this.updatePaddle();
        this.updateBall();
        this.updateParticles();
        this.updatePowerUps();
        this.checkCollisions();
        this.checkGameOver();
    }
    
    updatePaddle() {
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) {
            this.paddle.dx = -this.paddle.speed;
        } else if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) {
            this.paddle.dx = this.paddle.speed;
        } else {
            this.paddle.dx = 0;
        }
        
        this.paddle.x += this.paddle.dx;
        
        // Границы платформы
        if (this.paddle.x < 0) {
            this.paddle.x = 0;
        }
        if (this.paddle.x + this.paddle.width > this.width) {
            this.paddle.x = this.width - this.paddle.width;
        }
        
        // Мяч следует за платформой, если не запущен
        if (!this.ballLaunched) {
            this.ball.x = this.paddle.x + this.paddle.width / 2;
        }
    }
    
    updateBall() {
        if (!this.ballLaunched) return;
        
        this.ball.x += this.ball.dx;
        this.ball.y += this.ball.dy;
        
        // Отскок от стен
        if (this.ball.x - this.ball.radius <= 0 || this.ball.x + this.ball.radius >= this.width) {
            this.ball.dx = -this.ball.dx;
        }
        
        if (this.ball.y - this.ball.radius <= 0) {
            this.ball.dy = -this.ball.dy;
        }
        
        // Мяч упал
        if (this.ball.y + this.ball.radius >= this.height) {
            this.lives--;
            this.updateUI();
            
            if (this.lives <= 0) {
                this.gameOver();
            } else {
                this.resetBall();
            }
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.x += particle.dx;
            particle.y += particle.dy;
            particle.life--;
            
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    updatePowerUps() {
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            powerUp.y += powerUp.speed;
            
            // Проверка столкновения с платформой
            if (this.checkPowerUpCollision(powerUp)) {
                this.activatePowerUp(powerUp);
                this.powerUps.splice(i, 1);
            }
            
            // Удаление упавших power-ups
            if (powerUp.y > this.height) {
                this.powerUps.splice(i, 1);
            }
        }
    }
    
    checkCollisions() {
        // Столкновение мяча с платформой
        if (this.ballLaunched && this.checkBallPaddleCollision()) {
            this.ball.dy = -Math.abs(this.ball.dy);
            
            // Изменение направления в зависимости от места удара
            const hitPos = (this.ball.x - this.paddle.x) / this.paddle.width;
            this.ball.dx = (hitPos - 0.5) * 4;
            
            this.createParticles(this.ball.x, this.ball.y, '#4ecdc4');
        }
        
        // Столкновение мяча с блоками
        for (let i = this.blocks.length - 1; i >= 0; i--) {
            const block = this.blocks[i];
            if (block.visible && this.checkBallBlockCollision(block)) {
                this.ball.dy = -this.ball.dy;
                block.health--;
                
                if (block.health <= 0) {
                    block.visible = false;
                    this.score += 10;
                    this.createParticles(block.x + block.width/2, block.y + block.height/2, block.color);
                    
                    // Случайный power-up
                    if (Math.random() < 0.1) {
                        this.createPowerUp(block.x + block.width/2, block.y + block.height/2);
                    }
                }
                
                this.updateUI();
                break;
            }
        }
        
        // Проверка завершения уровня
        if (this.blocks.every(block => !block.visible)) {
            this.levelComplete();
        }
    }
    
    checkBallPaddleCollision() {
        return this.ball.x + this.ball.radius > this.paddle.x &&
               this.ball.x - this.ball.radius < this.paddle.x + this.paddle.width &&
               this.ball.y + this.ball.radius > this.paddle.y &&
               this.ball.y - this.ball.radius < this.paddle.y + this.paddle.height;
    }
    
    checkBallBlockCollision(block) {
        return this.ball.x + this.ball.radius > block.x &&
               this.ball.x - this.ball.radius < block.x + block.width &&
               this.ball.y + this.ball.radius > block.y &&
               this.ball.y - this.ball.radius < block.y + block.height;
    }
    
    checkPowerUpCollision(powerUp) {
        return powerUp.x + powerUp.width > this.paddle.x &&
               powerUp.x < this.paddle.x + this.paddle.width &&
               powerUp.y + powerUp.height > this.paddle.y &&
               powerUp.y < this.paddle.y + this.paddle.height;
    }
    
    createParticles(x, y, color) {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: x,
                y: y,
                dx: (Math.random() - 0.5) * 4,
                dy: (Math.random() - 0.5) * 4,
                color: color,
                life: 30
            });
        }
    }
    
    createPowerUp(x, y) {
        const types = ['expand', 'shrink', 'speed', 'slow'];
        const type = types[Math.floor(Math.random() * types.length)];
        
        this.powerUps.push({
            x: x - 15,
            y: y,
            width: 30,
            height: 30,
            type: type,
            speed: 2
        });
    }
    
    activatePowerUp(powerUp) {
        switch (powerUp.type) {
            case 'expand':
                this.paddle.width = Math.min(this.paddle.width + 20, 150);
                break;
            case 'shrink':
                this.paddle.width = Math.max(this.paddle.width - 20, 60);
                break;
            case 'speed':
                this.ball.speed = Math.min(this.ball.speed + 1, 8);
                break;
            case 'slow':
                this.ball.speed = Math.max(this.ball.speed - 1, 3);
                break;
        }
    }
    
    checkGameOver() {
        if (this.lives <= 0) {
            this.gameOver();
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOver').classList.remove('hidden');
    }
    
    levelComplete() {
        this.gameRunning = false;
        this.ballLaunched = false;
        document.getElementById('levelScore').textContent = this.score;
        document.getElementById('levelComplete').classList.remove('hidden');
    }
    
    hideModals() {
        document.getElementById('gameOver').classList.add('hidden');
        document.getElementById('levelComplete').classList.add('hidden');
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('level').textContent = this.level;
    }
    
    draw() {
        // Очистка canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Рисование платформы
        this.ctx.fillStyle = '#4ecdc4';
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);
        
        // Рисование мяча
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Рисование блоков
        this.blocks.forEach(block => {
            if (block.visible) {
                this.ctx.fillStyle = block.color;
                this.ctx.fillRect(block.x, block.y, block.width, block.height);
                
                // Границы блоков
                this.ctx.strokeStyle = '#fff';
                this.ctx.lineWidth = 1;
                this.ctx.strokeRect(block.x, block.y, block.width, block.height);
                
                // Показываем здоровье блока (если больше 1)
                if (block.health > 1) {
                    this.ctx.fillStyle = '#fff';
                    this.ctx.font = '12px Arial';
                    this.ctx.textAlign = 'center';
                    this.ctx.fillText(block.health.toString(), 
                                     block.x + block.width/2, 
                                     block.y + block.height/2 + 4);
                }
            }
        });
        
        // Рисование частиц
        this.particles.forEach(particle => {
            this.ctx.fillStyle = particle.color;
            this.ctx.globalAlpha = particle.life / 30;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, 2, 0, Math.PI * 2);
            this.ctx.fill();
        });
        this.ctx.globalAlpha = 1;
        
        // Рисование power-ups
        this.powerUps.forEach(powerUp => {
            this.ctx.fillStyle = this.getPowerUpColor(powerUp.type);
            this.ctx.fillRect(powerUp.x, powerUp.y, powerUp.width, powerUp.height);
            
            // Иконка power-up
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '16px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(this.getPowerUpSymbol(powerUp.type), 
                             powerUp.x + powerUp.width/2, 
                             powerUp.y + powerUp.height/2 + 5);
        });
        
        // Рисование сетки (опционально)
        this.drawGrid();
    }
    
    getPowerUpColor(type) {
        const colors = {
            'expand': '#4ecdc4',
            'shrink': '#ff6b6b',
            'speed': '#feca57',
            'slow': '#45b7d1'
        };
        return colors[type] || '#fff';
    }
    
    getPowerUpSymbol(type) {
        const symbols = {
            'expand': '↔',
            'shrink': '↕',
            'speed': '⚡',
            'slow': '🐌'
        };
        return symbols[type] || '?';
    }
    
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        // Вертикальные линии
        for (let x = 0; x <= this.width; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        
        // Горизонтальные линии
        for (let y = 0; y <= this.height; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }
    
    gameLoop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Запуск игры при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    new ArkanoidGame();
}); 