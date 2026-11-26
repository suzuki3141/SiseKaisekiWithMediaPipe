import {FilesetResolver, PoseLandmarker} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest";

let video = document.createElement("video");
let vision;
let poseLandmarker;
function clicked(){
    GetDecodedVideo(kaiseki);
}

function GetDecodedVideo(func){
    const files = $("getvideo").files[0];
    if(!files)reject(1);
    //要:ファイル型検証プログラム

    const Vurl = URL.createObjectURL(files);
    $("run1").setAttribute("disabled",true);
    video.src = Vurl;
    console.log(video);
    alert();
    video.addEventListener("loadeddata",func);
    //今のところ、うまくVideoを読み込めず、widthとheightが0になったまま。
}

async function kaiseki(){
    try{
        console.log(video.width,video.height);
        $("canv").setAttribute("width",video.width);
        $("canv").setAttribute("height",video.height);

        vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: "pose_landmarker_lite.task", delegate: "GPU" },
            runningMode: "VIDEO",
            numPoses: 1,
        });
        //再生
        video.CurrentTime = 0;
        video.play().then(() => {
            requestAnimationFrame(record);
        })
    }
    catch(er){
        console.error(er);
    }
}

function record(){
    const ctx = $("canv").getContext("2d");
    ctx.clearRect(0,0,$("canv").width,$("canv").height);
    ctx.drawImage(video,0,0);
    requestAnimationFrame(record);
}

function $(f){
    return document.getElementById(f);
}

window.addEventListener("load",function(){
    $("run1").addEventListener("click",clicked);
});