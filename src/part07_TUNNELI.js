//PART07: TUNNEL part : 
// Original code written in Turbo Pascal (in TUNNELI folder). Ported to C/OpenGL in SR-PORT
// Port of this part to js mostly copied and inspired from SR-PORT 

// Original name: 'Dottitunneli', code by TRUG

function TUNNELI() 
{

//************************************************************************************************************************************************************************************************************
//internal variables kept between frames

let PrevTunnelAnimationFrame;
let pcalc, cosit, sinit; 
let putki;  
let veke = 1060; 
let oldpos; 
let sade;

let donutSize = 5;    // Целевой размер от кнопок (от 1 до 10)
let currentSize = 5;  // Текущий плавный размер колец
let flashTimer = 0;   // Таймер вспышки
//************************************************************************************************************************************************************************************************************

function PartInit()
{
    PartName = "part07_TUNNELI";
    PartTargetFrameRate=70;  //originally based on a VGA Mode 13h (320x200@70Hz)
    //----------------- 
    // pre compute, and prepare data
    ballgen();
    singen();
    putki=new Array(101);  
    for (let x = 0; x <= 100; x++) 
    {
        putki[x]={};
        putki[x].x = putki[x].y = putki[x].c = 0;
    }

    sade=new Array(100); 
    oldpos = new Array(80 * 64); // Верните этот размер в PartInit()

    for (z = 0; z < 100; z++) sade[z] = Math.trunc( 16384 / ((z*7)+95) );
    //Build palette
    for (let x = 0; x <= 64; x++) SetVGAPaletteColor(64+x ,(64-x),(64-x),(64-x));
    for (let x = 0; x <= 64; x++) SetVGAPaletteColor(128+x,(64-x) *3 / 4,(64-x) *3 / 4,(64-x) *3 / 4);
    SetVGAPaletteColor(0,0,0,0);
    SetVGAPaletteColor(68,0,0,0);
    SetVGAPaletteColor(132,0,0,0);
    SetVGAPaletteColor(255,0,63,0);

    imageDatabuf32.fill(0xFF000000); //CLEAR SCREEN for 1st frame
	

}

//************************************************************************************************************************************************************************************************************
//called by main demo loop each time the screen has to be updated, time stamp is relative to part start
let oldposCounter = 0;

function PartRenderFrame()
{
    // Агрессивный перехват физических кодов клавиш
    if (typeof window !== 'undefined' && !window.tunnelGlobalKeys) {
        window.tunnelGlobalKeys = {};
        
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyW') {
                if (donutSize < 10) donutSize++;
            }
            if (e.code === 'KeyS') {
                if (donutSize > 1) donutSize--;
            }
        }, true); 
        
        window.tunnelGlobalKeys.initialized = true;
    }

    if (CurrentAnimationFrame <= veke)
    {
        for (let i = 0; i < AnimationFramesToRender; i++) AnimateOneTunnelFrame(ActualRenderedAnimationFrame + i);  
        RenderTunnelFrame(); 
        RenderRGBABufferToScreen320x200(); 
        
        // ОБНОВЛЕНИЕ СЧЁТЧИКА: Находим наш элемент и вписываем туда актуальный donutSize
        if (typeof document !== 'undefined') {
            let hud = document.getElementById('tunnel-hud');
            if (hud) {
                hud.innerText = `SIZE: ${donutSize}/10`;
            }
        }
    }
    else if (CurrentAnimationFrame > veke + 0) HasPartEnded = true; 
}




//************************************************************************************************************************************************************************************************************
// Заводим переменную для памяти размера прошлого кадра вне функции
if (typeof window !== 'undefined' && typeof window.tunnelLastSize === 'undefined') {
    window.tunnelLastSize = 5;
}

function RenderTunnelFrame()
{
    // 1. СИСТЕМНАЯ ОЧИСТКА ЭКРАНА С СПЛОШНЫМ ПОКРЫТИЕМ
    let bg = CurrentRGBAPalette[0]; 

    for (let i = 0; i < oldpos.length; i++) {
        let op = oldpos[i];
        if (op && op >= 0 && op < imageDatabuf32.length) {
            for (let yOffset = -6; yOffset <= 6; yOffset++) {
                let rowPos = op + (yOffset * 320);
                if (rowPos >= 0 && rowPos < imageDatabuf32.length) {
                    imageDatabuf32.fill(bg, rowPos - 6, rowPos + 7);
                }
            }
        }
        oldpos[i] = 0;
    }

    // Дополнительно затираем область, где рисовался счетчик в прошлом кадре (координаты 10x10, размер 60x10)
    for (let y = 8; y < 20; y++) {
        imageDatabuf32.fill(bg, y * 320 + 8, y * 320 + 70);
    }

    // Принудительно закрашиваем боковые слепые зоны
    for (let y = 0; y < 200; y++) {
        let lineStart = y * 320;
        imageDatabuf32.fill(bg, lineStart, lineStart + 15);         
        imageDatabuf32.fill(bg, lineStart + 305, lineStart + 320); 
    }

    // 2. ФИЗИКА ИНЕРЦИИ: плавно приближаем currentSize к donutSize
    currentSize += (donutSize - currentSize) * 0.15;
    let size = Math.max(1, Math.min(10, Math.round(currentSize)));

    // Маски круглых бубликов
    let circleOffsets = [];
    if (size === 1)  circleOffsets = [-320, 320, -1, 1];
    if (size === 2)  circleOffsets = [-320, 320, -1, 1, -321, -319, 319, 321];
    if (size === 3)  circleOffsets = [-640, 640, -2, 2, -321, -319, 319, 321, -322, -318, 318, 322];
    if (size === 4)  circleOffsets = [-640, 640, -3, 3, -641, -639, 639, 641, -323, -317, 317, 323, -322, -318, 318, 322];
    if (size === 5)  circleOffsets = [-960, 960, -3, 3, -961, -959, 959, 961, -642, -638, 638, 642, -323, -317, 317, 323];
    if (size === 6)  circleOffsets = [-960, 960, -4, 4, -961, -959, 959, 961, -642, -638, 638, 642, -643, -637, 637, 643, -324, -316, 316, 324];
    if (size === 7)  circleOffsets = [-1280, 1280, -4, 4, -1281, -1279, 1279, 1281, -962, -958, 958, 962, -643, -637, 637, 643, -324, -316, 316, 324];
    if (size === 8)  circleOffsets = [-1280, 1280, -5, 5, -1281, -1279, 1279, 1281, -963, -957, 957, 963, -644, -636, 636, 644, -324, -316, 316, 324];
    if (size === 9)  circleOffsets = [-1600, 1600, -5, 5, -1601, -1599, 1599, 1601, -1282, -1278, 1278, 1282, -963, -957, 957, 963, -644, -636, 636, 644, -325, -315, 315, 325];
    if (size === 10) circleOffsets = [-1600, 1600, -6, 6, -1601, -1599, 1599, 1601, -1283, -1277, 1277, 1283, -964, -956, 956, 964, -644, -636, 636, 644, -325, -315, 315, 325];

    // Палитра 10 цветов на каждый размер
    let donutColors = [
        0xFFFF0000, 0xFFFF8000, 0xFF00FF00, 0xFF00FF80, 0xFF00FFFF,
        0xFF0080FF, 0xFF0000FF, 0xFF8000FF, 0xFFFF00FF, 0xFFFFFFFF
    ];
    let color = donutColors[size - 1] || 0xFFFF0000;

    // 3. ГЛАВНЫЙ ЦИКЛ РЕНДЕРИНГА ТУННЕЛЯ
    for (x = 80, i = 0; x >= 4; x--, i++) {
        si = i * 80;
        bx = putki[x].x - putki[5].x; 
        by = putki[x].y - putki[5].y; 
        br = sade[x];
        bbc = putki[x].c + Math.trunc(x / 1.3); 
        pcp = pcalc[br];

        if (bbc >= 64) {
            for (let j = 0; j < 64; j++) {
                xpos = pcp[j].x + bx;
                ypos = pcp[j].y + by;

                if (xpos >= 15 && xpos <= 304 && ypos >= 12 && ypos <= 187) {
                    x1 = Math.trunc(xpos);
                    y1 = Math.trunc(ypos);
                    pos = x1 + y1 * 320;

                    for (let o = 0; o < circleOffsets.length; o++) {
                        imageDatabuf32[pos + circleOffsets[o]] = color;
                    }
                    oldpos[si] = pos; 
                }
                else { oldpos[si] = 0; }
                si++;
            }
        } else {
            for (let j = 0; j < 64; j++) { oldpos[si] = 0; si++; }
        }
    }

    // 4. ОТРИСОВКА ПИКСЕЛЬНОГО СЧЕТЧИКА "SIZE: XX" ПРЯМО НА СЦЕНЕ
    // Двоичные маски цифр 3x5 пикселей (1 - горит, 0 - пусто)
    let font3x5 = {
        'S': [0b111, 0b100, 0b111, 0b001, 0b111],
        'I': [0b111, 0b010, 0b010, 0b010, 0b111],
        'Z': [0b111, 0b001, 0b010, 0b100, 0b111],
        'E': [0b111, 0b100, 0b111, 0b100, 0b111],
        ':': [0b000, 0b010, 0b000, 0b010, 0b000],
        '0': [0b111, 0b101, 0b101, 0b101, 0b111],
        '1': [0b010, 0b110, 0b010, 0b010, 0b111],
        '2': [0b111, 0b001, 0b111, 0b100, 0b111],
        '3': [0b111, 0b001, 0b111, 0b001, 0b111],
        '4': [0b101, 0b101, 0b111, 0b001, 0b001],
        '5': [0b111, 0b100, 0b111, 0b001, 0b111],
        '6': [0b111, 0b100, 0b111, 0b101, 0b111],
        '7': [0b111, 0b001, 0b010, 0b100, 0b100],
        '8': [0b111, 0b101, 0b111, 0b101, 0b111],
        '9': [0b111, 0b101, 0b111, 0b001, 0b111]
    };

    // Переводим текущее значение в строку, например: "SIZE: 5" или "SIZE: 10"
    let hudText = `SIZE: ${donutSize}`;
    let startX = 20; // Позиция HUD на экране X
    let startY = 10; // Позиция HUD на экране Y
    let textColor = 0xFF00FF00; // Кислотно-зеленый цвет для текста HUD

    // Перебираем каждый символ строки
    for (let charIndex = 0; charIndex < hudText.length; charIndex++) {
        let char = hudText[charIndex];
        let matrix = font3x5[char];
        
        if (matrix) {
            // Рисуем символ 3х5 пикселей (удваиваем размер для жирности — 6х10)
            for (let row = 0; row < 5; row++) {
                let byte = matrix[row];
                for (let col = 0; col < 3; col++) {
                    // Проверяем бит слева направо
                    if ((byte & (0b100 >> col)) !== 0) {
                        let px = startX + (charIndex * 8) + (col * 2);
                        let py = startY + (row * 2);
                        
                        // Закрашиваем блок 2х2 пикселя для каждого бита шрифта
                        let textPos = px + py * 320;
                        if (textPos >= 0 && textPos < imageDatabuf32.length) {
                            imageDatabuf32[textPos] = textColor;
                            imageDatabuf32[textPos + 1] = textColor;
                            imageDatabuf32[textPos + 320] = textColor;
                            imageDatabuf32[textPos + 321] = textColor;
                        }
                    }
                }
            }
        }
    }
}




//************************************************************************************************************************************************************************************************************
function AnimateOneTunnelFrame(CurrentFrame)   
{
    putki[100]={}; 
    putki[100].x = -sinit[(CurrentFrame*3) & 4095];  
    putki[100].y = sinit[(CurrentFrame*2) & 4095]-cosit[CurrentFrame & 2047]+sinit[CurrentFrame & 4095];
 
    for (let i=0;i<100;i++) putki[i]=putki[i+1]; 

    if ((CurrentFrame & 15) > 7) putki[99].c = 128; else putki[99].c = 64;  
    if (CurrentFrame >= veke-102) putki[99].c = 0;  
}

//************************************************************************************************************************************************************************************************************
function ballgen()
{
    pcalc=new Array(138);
    let z, a;
    for (z = 10; z < 148; z++)   
    {
        pcalc[z-10]=new Array(64);
        for (a = 0; a < 64; a++)   
        {
            pcalc[z - 10][a]= { };
            pcalc[z - 10][a].x = 160 + Math.trunc(Math.sin(a * Math.PI / 32) * (1.7 * z));
            pcalc[z - 10][a].y = 100 + Math.trunc(Math.cos(a * Math.PI  / 32) * z);
        }
    }
}

function singen()  
{
    let x;
    sinit=new Array(4096);
    cosit=new Array(2048);
    for (x = 0; x < 4096; x++) sinit[x] = Math.sin(Math.PI*x/128)*((1.0*x*3) / 128);
    for (x = 0; x < 2048; x++) cosit[x] = Math.cos(Math.PI*x/128)*((1.0*x*4) / 64);
}

function PartLeave()
{

    pcalc = cosit = sinit = oldpos = putki = sade = 0; 
}

return { init: () => { PartInit(); },   update: () => { PartRenderFrame();},  end: () => { PartLeave();}};

}
