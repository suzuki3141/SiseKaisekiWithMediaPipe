import {FilesetResolver, PoseLandmarker, DrawingUtils} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest";

let video = document.createElement("video");
let vision;
let poseLandmarker;
let memorycanv = new OffscreenCanvas(100,100);
let mult;
let result = new Object();
let outputed = false;
let framefixed;
let fixtime;
let Nforfix = 0;
let movietype;
function clicked(){
    framefixed = ($("framefixedcheck").value == "true");
    if(framefixed)fixtime = Number($("fixtimeset").value);
    else movietype = Number($("movietype").value);
    GetDecodedVideo(kaiseki);
}

function GetDecodedVideo(func){
    const files = $("getvideo").files[0];
    if(!files)return(1);
    if(!files.type.startsWith("video/"))return 2;
    if(!video.canPlayType(files.type))return 3;
    const Vurl = URL.createObjectURL(files);
    $("run1").setAttribute("disabled",true);
    video.src = Vurl;
    video.addEventListener("loadedmetadata",func);
}

async function kaiseki(){
    try{
        memorycanv.width = video.videoWidth;
        memorycanv.height = video.videoHeight;
        mult = Math.min((window.innerWidth - 15) / video.videoWidth,(window.innerHeight - $("canv").getBoundingClientRect().y - 15) / video.videoHeight);
        $("canv").setAttribute("width",video.videoWidth * mult);
        $("canv").setAttribute("height",video.videoHeight * mult);

        vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: "pose_landmarker_lite.task", delegate: "GPU" },
            runningMode: "IMAGE",
            numPoses: 1,
        });
        //再生
        video.currentTime = 0;
        if(video.paused == true)await video.play();
        if(framefixed)video.pause();
        requestAnimationFrame(record);
    }
    catch(er){
        console.error(er);
    }
}

function record(){
    if(!video.paused || framefixed){
        //メモリーキャンバスに描画して処理実行
        const mctx = memorycanv.getContext("2d");
        mctx.drawImage(video,0,0);

        //姿勢解析
        const nowdata = poseLandmarker.detect(memorycanv);
        //情報記録
        const memo = nowdata.worldLandmarks[0];
        const LM =  nowdata.landmarks[0];
        const now = video.currentTime;
        if(memo != undefined && LM != undefined){
            result[now] = [];
            for(let i = 0;i < 33;i++){
                result[now].push(new Object({
                    ID: i,
                    WorldX: memo[i].x,
                    WorldY: memo[i].y,
                    WorldZ: memo[i].z,
                    VideoX: LM[i].x * video.videoWidth,
                    VideoY: LM[i].y * video.videoHeight,
                }));
            };
        }

        if(!framefixed && movietype == 3)mctx.clearRect(0,0,memorycanv.width,memorycanv.height);

        if(!framefixed){
            if(!framefixed && (movietype == 2 || movietype == 3)){
                //追加処理
                let DU = new DrawingUtils(mctx);
                DU.drawConnectors(nowdata.landmarks[0],PoseLandmarker.POSE_CONNECTIONS,{
                    color:"#00FF00",
                    lineWidth:4
                });
                DU.drawLandmarks(nowdata.landmarks[0], {
                    color: "#FF0000",
                    lineWidth: 2,
                    radius: 5
                });
            }

            //転写処理
            const ctx = $("canv").getContext("2d");
            ctx.clearRect(0,0,memorycanv.width * mult,memorycanv.height * mult);
            ctx.drawImage(memorycanv,0,0,memorycanv.width * mult,memorycanv.height * mult);
            requestAnimationFrame(record);
        }
        if(framefixed){
            if((Nforfix + fixtime) <= video.duration){
                Nforfix += fixtime;
                video.currentTime = Nforfix;
                video.play().then(() => {
                    video.pause();
                    requestAnimationFrame(record);
                })
            }
            else{
                framefixed = false;
                requestAnimationFrame(record);
            }
        };
    }
    else if(!outputed){
        let wid = Number($("canv").getAttribute("width"));
        let hei = Number($("canv").getAttribute("height"));
        $("canv").getContext("2d").clearRect(0,0,wid,hei);
        $("canv").hidden = true;
        memorycanv = null;
        const gotdata = JSON.stringify(result);
        $("after").innerHTML = '<p>再生終了</p><p>"時間":[{ID:"体の部位を示すID", WorldX:~,WorldY:~,WorldZ:~ ←腰を原点としたとき何mのところに位置するか, VideoX:~,VideoY:~ ←動画上のどこに位置するか(左上が原点)} ×33部位]</p><p>取得した情報(JSON)は↓の通り</p><textarea id="resultbox" readonly="true"/>';
        const rb = $("resultbox");
        rb.style.height = String(window.innerHeight - rb.getBoundingClientRect().y - 15) + "px";
        rb.value = gotdata;

        outputed = true;
    }
}

function $(f){
    return document.getElementById(f);
}

window.addEventListener("load",function(){
    $("run1").addEventListener("click",clicked);
});

$("framefixedcheck").addEventListener("change",() => {
    if($("framefixedcheck").value == "true")$("extra").innerHTML = "<label>強制させる間隔(秒)</label><input type='number' id='fixtimeset'>";
    else $("extra").innerHTML = "<label>動画表示方法</label><select id='movietype'><option value='1'>動画のみ表示</option><option value='2'>動画と骨格を表示</option><option value='3'>骨格のみ表示</option></select>";
})