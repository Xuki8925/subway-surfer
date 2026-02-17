class SubwayRunner {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Game state
        this.isRunning = false;
        this.isPaused = false;
        this.gameSpeed = 5;
        this.score = 0;
        this.coins = 0;
        
        // Player properties
        this.player = {
            x: this.canvas.width / 2 - 25,
            y: this.canvas.height - 100,
            width: 50,
            height: 60,
            lane: 1, // 0 = left, 1 = middle, 2 = right
            isJumping: false,
            isSliding: false,
            jumpHeight: 0,
            color: '#FF6B6B'
        };
        
        // Lane positions
        this.lanes = [
            this.canvas.width / 2 - 150,
            this.canvas.width / 2 - 25,
            this.canvas.width / 2 + 100
        ];
        
        // Game objects
        this.obstacles = [];
        this.coinsArray = [];
        this.particles = [];
        
        // Auto features
        this.autoAvoid = true;
        this.autoCoin = true;
        this.showPath = false;
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.updateUI();
        this.showMessage('Subway Runner', 'Bấm Bắt đầu để chơi!');
    }
    
    bindEvents() {
        // Button events
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetGame());
        
        // Feature toggles
        document.getElementById('autoAvoid').addEventListener('change', (e) => {
            this.autoAvoid = e.target.checked;
        });
        
        document.getElementById('autoCoin').addEventListener('change', (e) => {
            this.autoCoin = e.target.checked;
        });
        
        document.getElementById('showPath').addEventListener('change', (e) => {
            this.showPath = e.target.checked;
        });
        
        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        // Mobile touch controls
        this.bindTouchControls();
        
        // Touch gestures on canvas
        this.bindTouchGestures();
    }
    
    bindTouchControls() {
        const touchButtons = document.querySelectorAll('.touch-btn');
        
        touchButtons.forEach(btn => {
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                const action = e.target.closest('.touch-btn').dataset.action;
                this.handleTouchAction(action);
            });
            
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const action = e.target.closest('.touch-btn').dataset.action;
                this.handleTouchAction(action);
            });
        });
    }
    
    bindTouchGestures() {
        let startX, startY, startTime;
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            startX = touch.clientX;
            startY = touch.clientY;
            startTime = Date.now();
        }, { passive: false });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (!startX || !startY) return;
            
            const touch = e.changedTouches[0];
            const endX = touch.clientX;
            const endY = touch.clientY;
            const deltaX = endX - startX;
            const deltaY = endY - startY;
            const deltaTime = Date.now() - startTime;
            
            // Ignore very slow gestures
            if (deltaTime > 300) return;
            
            const minSwipeDistance = 50;
            
            // Horizontal swipes
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                if (Math.abs(deltaX) > minSwipeDistance) {
                    if (deltaX > 0) {
                        this.handleTouchAction('right');
                    } else {
                        this.handleTouchAction('left');
                    }
                }
            }
            // Vertical swipes
            else {
                if (Math.abs(deltaY) > minSwipeDistance) {
                    if (deltaY < 0) {
                        this.handleTouchAction('jump');
                    } else {
                        this.handleTouchAction('slide');
                    }
                }
            }
            
            startX = startY = null;
        }, { passive: false });
        
        // Prevent scrolling on canvas
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
        }, { passive: false });
    }
    
    handleTouchAction(action) {
        if (!this.isRunning || this.isPaused) return;
        
        switch(action) {
            case 'left':
                this.movePlayer(-1);
                break;
            case 'right':
                this.movePlayer(1);
                break;
            case 'jump':
                this.jump();
                break;
            case 'slide':
                this.slide();
                break;
        }
    }
    
    handleKeyPress(e) {
        if (!this.isRunning || this.isPaused) return;
        
        switch(e.key) {
            case 'a':
            case 'A':
            case 'ArrowLeft':
                this.movePlayer(-1);
                break;
            case 'd':
            case 'D':
            case 'ArrowRight':
                this.movePlayer(1);
                break;
            case 'w':
            case 'W':
            case 'ArrowUp':
                this.jump();
                break;
            case 's':
            case 'S':
            case 'ArrowDown':
                this.slide();
                break;
        }
    }
    
    movePlayer(direction) {
        if (!this.autoAvoid) {
            this.player.lane = Math.max(0, Math.min(2, this.player.lane + direction));
            this.player.x = this.lanes[this.player.lane];
        }
    }
    
    jump() {
        if (!this.player.isJumping && !this.player.isSliding) {
            this.player.isJumping = true;
            this.player.jumpHeight = 0;
        }
    }
    
    slide() {
        if (!this.player.isSliding && !this.player.isJumping) {
            this.player.isSliding = true;
            setTimeout(() => {
                this.player.isSliding = false;
            }, 800);
        }
    }
    
    startGame() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.hideMessage();
            this.gameLoop();
        }
    }
    
    togglePause() {
        if (this.isRunning) {
            this.isPaused = !this.isPaused;
            if (!this.isPaused) {
                this.gameLoop();
            }
        }
    }
    
    resetGame() {
        this.isRunning = false;
        this.isPaused = false;
        this.score = 0;
        this.coins = 0;
        this.gameSpeed = 5;
        this.obstacles = [];
        this.coinsArray = [];
        this.particles = [];
        this.player.lane = 1;
        this.player.x = this.lanes[1];
        this.player.y = this.canvas.height - 100;
        this.player.isJumping = false;
        this.player.isSliding = false;
        this.player.jumpHeight = 0;
        
        this.updateUI();
        this.showMessage('Khởi động lại', 'Bấm Bắt đầu để chơi lại!');
        this.draw();
    }
    
    spawnObstacle() {
        if (Math.random() < 0.02 + this.gameSpeed * 0.001) {
            const lane = Math.floor(Math.random() * 3);
            this.obstacles.push({
                x: this.lanes[lane],
                y: -50,
                width: 50,
                height: 60,
                lane: lane,
                type: Math.random() < 0.7 ? 'box' : 'barrier'
            });
        }
    }
    
    spawnCoin() {
        if (Math.random() < 0.03) {
            const lane = Math.floor(Math.random() * 3);
            this.coinsArray.push({
                x: this.lanes[lane] + 15,
                y: -20,
                width: 20,
                height: 20,
                lane: lane,
                collected: false
            });
        }
    }
    
    updatePlayer() {
        // Handle jumping
        if (this.player.isJumping) {
            this.player.jumpHeight += 8;
            if (this.player.jumpHeight >= 100) {
                this.player.isJumping = false;
                this.player.jumpHeight = 100;
            }
            this.player.y = this.canvas.height - 100 - this.player.jumpHeight;
        } else if (this.player.jumpHeight > 0) {
            this.player.jumpHeight -= 8;
            if (this.player.jumpHeight <= 0) {
                this.player.jumpHeight = 0;
                this.player.y = this.canvas.height - 100;
            } else {
                this.player.y = this.canvas.height - 100 - this.player.jumpHeight;
            }
        }
        
        // Auto obstacle avoidance
        if (this.autoAvoid) {
            this.autoAvoidObstacles();
        }
        
        // Auto coin collection
        if (this.autoCoin) {
            this.autoCollectCoins();
        }
    }
    
    autoAvoidObstacles() {
        const dangerZone = 150;
        let safeLanes = [0, 1, 2];
        
        // Check for obstacles in danger zone
        this.obstacles.forEach(obstacle => {
            if (obstacle.y > this.player.y - dangerZone && obstacle.y < this.player.y + 100) {
                safeLanes = safeLanes.filter(lane => lane !== obstacle.lane);
            }
        });
        
        // Move to safe lane if current lane is not safe
        if (!safeLanes.includes(this.player.lane) && safeLanes.length > 0) {
            const targetLane = safeLanes[Math.floor(Math.random() * safeLanes.length)];
            this.player.lane = targetLane;
            this.player.x = this.lanes[targetLane];
            
            // Create avoidance particle effect
            this.createParticle(this.player.x + 25, this.player.y + 30, '#00FF00');
        }
        
        // Auto jump for barriers
        this.obstacles.forEach(obstacle => {
            if (obstacle.lane === this.player.lane && 
                obstacle.type === 'barrier' &&
                obstacle.y > this.player.y - 80 && obstacle.y < this.player.y + 20) {
                if (!this.player.isJumping) {
                    this.jump();
                }
            }
        });
    }
    
    autoCollectCoins() {
        const collectZone = 100;
        
        this.coinsArray.forEach(coin => {
            if (!coin.collected && 
                coin.y > this.player.y - collectZone && 
                coin.y < this.player.y + 50) {
                
                // Move to coin's lane
                if (coin.lane !== this.player.lane) {
                    this.player.lane = coin.lane;
                    this.player.x = this.lanes[coin.lane];
                }
            }
        });
    }
    
    updateObstacles() {
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            this.obstacles[i].y += this.gameSpeed;
            
            // Remove obstacles that are off screen
            if (this.obstacles[i].y > this.canvas.height) {
                this.obstacles.splice(i, 1);
                this.score += 10;
            }
        }
    }
    
    updateCoins() {
        for (let i = this.coinsArray.length - 1; i >= 0; i--) {
            const coin = this.coinsArray[i];
            coin.y += this.gameSpeed;
            
            // Check collision with player
            if (this.checkCollision(this.player, coin)) {
                coin.collected = true;
                this.coins++;
                this.score += 50;
                this.createParticle(coin.x, coin.y, '#FFD700');
                this.coinsArray.splice(i, 1);
            } else if (coin.y > this.canvas.height) {
                this.coinsArray.splice(i, 1);
            }
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.y -= 2;
            particle.alpha -= 0.02;
            
            if (particle.alpha <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    createParticle(x, y, color) {
        for (let i = 0; i < 5; i++) {
            this.particles.push({
                x: x + (Math.random() - 0.5) * 20,
                y: y + (Math.random() - 0.5) * 20,
                color: color,
                alpha: 1
            });
        }
    }
    
    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    checkCollisions() {
        // Check obstacle collisions
        this.obstacles.forEach(obstacle => {
            if (this.checkCollision(this.player, obstacle)) {
                if (obstacle.type === 'barrier' && this.player.isJumping) {
                    return; // Can jump over barriers
                }
                this.gameOver();
            }
        });
    }
    
    gameOver() {
        this.isRunning = false;
        this.showMessage('Game Over!', `Điểm: ${this.score} | Xu: ${this.coins}`);
    }
    
    update() {
        if (!this.isRunning || this.isPaused) return;
        
        this.spawnObstacle();
        this.spawnCoin();
        
        this.updatePlayer();
        this.updateObstacles();
        this.updateCoins();
        this.updateParticles();
        
        this.checkCollisions();
        
        // Increase game speed gradually
        this.gameSpeed = Math.min(15, 5 + this.score * 0.001);
        
        this.updateUI();
    }
    
    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background (subway tracks)
        this.drawBackground();
        
        // Draw safe path indicators
        if (this.showPath && this.isRunning) {
            this.drawSafePath();
        }
        
        // Draw obstacles
        this.obstacles.forEach(obstacle => this.drawObstacle(obstacle));
        
        // Draw coins
        this.coinsArray.forEach(coin => this.drawCoin(coin));
        
        // Draw particles
        this.particles.forEach(particle => this.drawParticle(particle));
        
        // Draw player
        this.drawPlayer();
    }
    
    drawBackground() {
        // Draw lanes
        this.ctx.strokeStyle = '#666';
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([10, 10]);
        
        for (let i = 0; i < 4; i++) {
            const x = this.canvas.width / 2 - 175 + i * 75;
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        this.ctx.setLineDash([]);
    }
    
    drawSafePath() {
        const safeLanes = [0, 1, 2];
        
        // Remove unsafe lanes
        this.obstacles.forEach(obstacle => {
            if (obstacle.y > this.player.y - 150 && obstacle.y < this.player.y + 100) {
                const index = safeLanes.indexOf(obstacle.lane);
                if (index > -1) safeLanes.splice(index, 1);
            }
        });
        
        // Highlight safe lanes
        safeLanes.forEach(lane => {
            this.ctx.fillStyle = 'rgba(0, 255, 0, 0.2)';
            this.ctx.fillRect(this.lanes[lane] - 10, 0, 70, this.canvas.height);
        });
    }
    
    drawPlayer() {
        const playerHeight = this.player.isSliding ? 30 : this.player.height;
        const playerY = this.player.isSliding ? this.player.y + 30 : this.player.y;
        
        this.ctx.fillStyle = this.player.color;
        this.ctx.fillRect(this.player.x, playerY, this.player.width, playerHeight);
        
        // Add simple face
        this.ctx.fillStyle = '#FFF';
        this.ctx.fillRect(this.player.x + 10, playerY + 10, 8, 8);
        this.ctx.fillRect(this.player.x + 32, playerY + 10, 8, 8);
        
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(this.player.x + 20, playerY + 25, 10, 5);
    }
    
    drawObstacle(obstacle) {
        if (obstacle.type === 'box') {
            this.ctx.fillStyle = '#8B4513';
            this.ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            
            // Add texture
            this.ctx.strokeStyle = '#654321';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        } else { // barrier
            this.ctx.fillStyle = '#FF4444';
            this.ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            
            // Add warning stripes
            this.ctx.fillStyle = '#FFD700';
            for (let i = 0; i < 3; i++) {
                this.ctx.fillRect(obstacle.x, obstacle.y + i * 20, obstacle.width, 5);
            }
        }
    }
    
    drawCoin(coin) {
        this.ctx.fillStyle = '#FFD700';
        this.ctx.beginPath();
        this.ctx.arc(coin.x + 10, coin.y + 10, 10, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Add shine effect
        this.ctx.fillStyle = '#FFF';
        this.ctx.beginPath();
        this.ctx.arc(coin.x + 7, coin.y + 7, 3, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawParticle(particle) {
        this.ctx.globalAlpha = particle.alpha;
        this.ctx.fillStyle = particle.color;
        this.ctx.beginPath();
        this.ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.globalAlpha = 1;
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('coins').textContent = this.coins;
        document.getElementById('speed').textContent = Math.floor(this.gameSpeed);
    }
    
    showMessage(title, text) {
        document.getElementById('messageTitle').textContent = title;
        document.getElementById('messageText').textContent = text;
        document.getElementById('gameMessage').classList.remove('hidden');
    }
    
    hideMessage() {
        document.getElementById('gameMessage').classList.add('hidden');
    }
    
    gameLoop() {
        if (!this.isRunning || this.isPaused) return;
        
        this.update();
        this.draw();
        
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.game = new SubwayRunner();
});