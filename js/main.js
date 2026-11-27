var gameLoop = false;

$(document).ready(function() {
   jump();                                                       // se registra UNA sola vez
   $(document).on("click", "#replay", function(){ restart() });  // delegado, porque #replay se crea dinámicamente
   startGame();   //Starts the mainLoop at 60fps
});

function mainloop() {        
   bird.velocityY -= environment.gravity;
   bird.positionY -= bird.velocityY; 
   
   // Aqui los pasamos el valor de la posicion en cada momento al CSS.
   $(".bird").css({"top": bird.positionY + "px"}) 

   // Establece los limites en el mapa
   offLimits();

   //Bucle para generar obstaculos cada 45fps
   obstacleTimer();
   
   //Elimina los obstaculos que se han salido del mapa
   obstacleDelete();
   
   //Detecta cuando bird ha hecho colision
   isCollide();

   //Hace que el objeto avance
   executeMove();

   //Elimina los objetos que se salen del mapa
   executeRemoveItem();

   //Los crea aleatoriamente
   executeAddRandom();

   //Establece cuando el bird es invencible
   invencibility();

   //Lleva la cuenta de la puntuacion
   score.increase(); 

   //Lleva la cuenta de cuando la puntuacion aumenta por coger algo
   score.multiplyScore();

   //Aumenta la dificultad a medida que ganas puntos
   addDificutly();

   //Muestra el score en el menu de Game Over
   showScore();
};