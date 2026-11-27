import {FilesetResolver, PoseLandmarker} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest";

let video = document.createElement("video");
let vision;
let poseLandmarker;
let memorycanv = new OffscreenCanvas(100,100);
let mult;
let result = new Object();
let outputed = false;
function clicked(){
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
        requestAnimationFrame(record);
    }
    catch(er){
        console.error(er);
    }
}

function record(){
    if(!video.paused){
        //メモリーキャンバスに描画して処理実行
        const mctx = memorycanv.getContext("2d");
        mctx.drawImage(video,0,0);

        //姿勢解析
        const nowdata = poseLandmarker.detect(memorycanv);
        //情報記録
        result[video.currentTime] = nowdata;

        //転写処理
        const ctx = $("canv").getContext("2d");
        ctx.drawImage(memorycanv,0,0,memorycanv.width * mult,memorycanv.height * mult);
        requestAnimationFrame(record);
    }
    else if(!outputed){
        console.log(result);

        outputed = true;
    }
}

function $(f){
    return document.getElementById(f);
}

window.addEventListener("load",function(){
    $("run1").addEventListener("click",clicked);
});