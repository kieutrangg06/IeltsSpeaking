// Component thu âm giọng nói qua micro (MediaRecorder), vẽ sóng âm Canvas và nhận diện chữ trực tiếp (SpeechRecognition)
"use client";
import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle } from "react";
import { Mic, Square, RotateCcw, Volume2, AlertCircle, CheckCircle, Radio, FileText } from "lucide-react";
// Định dạng giây thành mm:ss (ví dụ 65 -> "01:05")
const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
export const AudioRecorder = forwardRef(({ onRecordingComplete, onRecordingStateChange, isSubmitting = false, disabled = false, maxSeconds }, ref) => {
    const [isRecording, setIsRecording] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [audioUrl, setAudioUrl] = useState(null);
    const [transcript, setTranscript] = useState("");
    const [errorMessage, setErrorMessage] = useState(null);
    const mediaRecorderRef = useRef(null);
    const streamRef = useRef(null);
    const audioChunksRef = useRef([]);
    const timerIntervalRef = useRef(null);
    const canvasRef = useRef(null);
    const animationFrameRef = useRef(null);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const recognitionRef = useRef(null);
    const transcriptRef = useRef("");
    const audioBlobRef = useRef(null);
    // Cho phép trang cha (PracticeRoomPage) gọi hàm start/stop/reset trực tiếp qua ref
    useImperativeHandle(ref, () => ({
        start: () => {
            if (!isRecording && !disabled) {
                startRecording();
            }
        },
        stop: () => {
            if (isRecording) {
                stopRecording();
            }
        },
        reset: () => {
            resetRecording();
        },
    }));
    // Xin quyền micro, khởi tạo MediaRecorder thu âm và bật sóng âm + nhận diện giọng nói
    const startRecording = async () => {
        setErrorMessage(null);
        audioChunksRef.current = [];
        setAudioUrl(null);
        setTranscript("");
        transcriptRef.current = "";
        audioBlobRef.current = null;
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error("Trình duyệt không hỗ trợ ghi âm microphone.");
            }
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            let mimeType = "audio/webm;codecs=opus";
            if (!MediaRecorder.isTypeSupported(mimeType)) {
                mimeType = MediaRecorder.isTypeSupported("audio/webm")
                    ? "audio/webm"
                    : MediaRecorder.isTypeSupported("audio/mp4")
                        ? "audio/mp4"
                        : "";
            }
            const options = mimeType ? { mimeType } : undefined;
            const mediaRecorder = new MediaRecorder(stream, options);
            mediaRecorderRef.current = mediaRecorder;
            mediaRecorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };
            mediaRecorder.onstop = () => {
                const mime = mediaRecorder.mimeType || "audio/webm";
                const audioBlob = new Blob(audioChunksRef.current, { type: mime });
                audioBlobRef.current = audioBlob;
                const url = URL.createObjectURL(audioBlob);
                setAudioUrl(url);
                onRecordingComplete(audioBlob, transcriptRef.current);
            };
            mediaRecorder.start(200);
            setIsRecording(true);
            if (onRecordingStateChange)
                onRecordingStateChange(true);
            setRecordingDuration(0);
            timerIntervalRef.current = setInterval(() => {
                setRecordingDuration((prev) => {
                    const next = prev + 1;
                    if (maxSeconds && next >= maxSeconds) {
                        stopRecording();
                    }
                    return next;
                });
            }, 1000);
            setupVisualizer(stream);
            startSpeechRecognition();
        }
        catch (err) {
            console.error("Microphone error:", err);
            setErrorMessage(err.name === "NotAllowedError" || err.name === "PermissionDeniedError"
                ? "Trình duyệt chưa được cấp quyền Microphone. Vui lòng nhấn biểu tượng ổ khóa cạnh thanh địa chỉ để cho phép truy cập micro."
                : err.message || "Không thể khởi động microphone.");
        }
    };
    // Bật Web Speech API của trình duyệt để chuyển giọng nói thành chữ trực tiếp (tiếng Anh)
    const startSpeechRecognition = () => {
        try {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition) {
                const recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.lang = "en-US";
                recognition.onresult = (event) => {
                    let current = "";
                    for (let i = 0; i < event.results.length; i++) {
                        current += event.results[i][0].transcript + " ";
                    }
                    const trimmed = current.trim();
                    transcriptRef.current = trimmed;
                    setTranscript(trimmed);
                };
                recognition.onerror = (e) => {
                    console.warn("Speech recognition notice:", e.error);
                };
                recognition.start();
                recognitionRef.current = recognition;
            }
        }
        catch (e) {
            console.warn("Speech recognition unavailable:", e);
        }
    };
    // Dùng AudioContext + AnalyserNode để vẽ cột sóng âm theo giọng nói lên thẻ <canvas>
    const setupVisualizer = (stream) => {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const audioContext = new AudioCtx();
            audioContextRef.current = audioContext;
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 64;
            analyserRef.current = analyser;
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(analyser);
            const canvas = canvasRef.current;
            if (!canvas)
                return;
            const canvasCtx = canvas.getContext("2d");
            if (!canvasCtx)
                return;
            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            const draw = () => {
                animationFrameRef.current = requestAnimationFrame(draw);
                analyser.getByteFrequencyData(dataArray);
                canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
                const barWidth = (canvas.width / bufferLength) * 1.5;
                let barHeight;
                let x = 0;
                for (let i = 0; i < bufferLength; i++) {
                    barHeight = (dataArray[i] / 255) * canvas.height * 0.9;
                    // IELTS Crimson Red wave bars
                    canvasCtx.fillStyle = "#a6192e";
                    canvasCtx.fillRect(x, (canvas.height - barHeight) / 2, barWidth - 2, barHeight || 3);
                    x += barWidth;
                }
            };
            draw();
        }
        catch (e) {
            console.warn("Visualizer failed to start", e);
        }
    };
    // Dừng ghi âm, tắt micro, dừng nhận diện giọng nói và dọn dẹp timer/animation
    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }
        if (recognitionRef.current) {
            try {
                recognitionRef.current.stop();
            }
            catch (e) { }
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
        }
        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
        }
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
        if (audioContextRef.current && audioContextRef.current.state !== "closed") {
            audioContextRef.current.close().catch(() => { });
        }
        setIsRecording(false);
        if (onRecordingStateChange)
            onRecordingStateChange(false);
    };
    // Xóa bản ghi âm hiện tại để thí sinh thu âm lại từ đầu
    const resetRecording = () => {
        stopRecording();
        setAudioUrl(null);
        setTranscript("");
        transcriptRef.current = "";
        audioChunksRef.current = [];
        audioBlobRef.current = null;
        setRecordingDuration(0);
        setErrorMessage(null);
    };
    // Cập nhật transcript khi thí sinh tự sửa lỗi chính tả trước lúc nộp bài
    const handleTranscriptChange = (newVal) => {
        setTranscript(newVal);
        transcriptRef.current = newVal;
        if (audioBlobRef.current) {
            onRecordingComplete(audioBlobRef.current, newVal);
        }
    };
    // Tự động tắt micro khi rời khỏi trang thi
    useEffect(() => {
        return () => {
            stopRecording();
        };
    }, []);
    const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
    return (<div className="w-full flex flex-col items-center p-6 rounded-xl bg-white border border-gray-200 shadow-sm">
        {/* Error alert */}
        {errorMessage && (<div className="w-full mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#a6192e]"/>
            <span>{errorMessage}</span>
          </div>)}

        {/* Visualizer canvas */}
        <div className="w-full h-24 mb-4 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center overflow-hidden relative">
          {isRecording ? (<canvas ref={canvasRef} width={360} height={96} className="w-full h-full"/>) : audioUrl ? (<div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold bg-emerald-50 px-3 py-1.5 rounded border border-emerald-200">
              <CheckCircle className="w-4 h-4 text-emerald-600"/>
              <span>Đã hoàn thành ghi âm ({formatTime(recordingDuration)})</span>
            </div>) : (<div className="flex flex-col items-center gap-1.5 text-gray-400 text-xs">
              <Volume2 className="w-5 h-5 opacity-60 text-gray-400"/>
              <span>Bấm &ldquo;Bắt đầu ghi âm&rdquo; khi sẵn sàng nói</span>
            </div>)}
        </div>

        {/* Live speech preview while speaking */}
        {isRecording && (<div className="w-full mb-4 p-3 rounded-lg bg-[#fdf2f2] border border-[#fecaca] text-xs text-[#a6192e] animate-fadeIn flex items-start gap-2">
            <Radio className="w-3.5 h-3.5 text-[#a6192e] shrink-0 mt-0.5 animate-pulse"/>
            <div>
              <span className="font-bold">Đang nhận diện giọng nói: </span>
              <span className="italic">
                {transcript ? `"${transcript}"` : "(Hãy bắt đầu nói bằng tiếng Anh vào micro...)"}
              </span>
            </div>
          </div>)}

        {/* Duration display */}
        <div className="flex items-center gap-2 mb-4">
          <span className={`w-3 h-3 rounded-full ${isRecording ? "bg-[#a6192e] animate-ping" : audioUrl ? "bg-emerald-600" : "bg-gray-300"}`}/>
          <span className="font-mono text-2xl font-black tracking-tight text-gray-900">
            {formatTime(recordingDuration)}
          </span>
          {isRecording && (<span className="text-[11px] font-bold uppercase tracking-wider text-[#a6192e] bg-[#fdf2f2] px-2.5 py-0.5 rounded border border-[#fecaca]">
              Đang ghi âm
            </span>)}
        </div>

        {/* Audio playback when recorded */}
        {audioUrl && !isRecording && (<div className="w-full mb-4 p-4 rounded-lg bg-gray-50 border border-gray-200">
            <div className="text-xs font-semibold text-gray-700 mb-2 flex items-center justify-between">
              <span>Nghe lại bài nói vừa ghi âm</span>
              <button onClick={resetRecording} disabled={isSubmitting} className="flex items-center gap-1 text-[#a6192e] hover:text-[#871223] font-semibold transition disabled:opacity-50">
                <RotateCcw className="w-3.5 h-3.5"/> Ghi âm lại
              </button>
            </div>
            <audio src={audioUrl} controls className="w-full h-10 rounded outline-none"/>
          </div>)}

        {/* Editable Transcript Card after recording */}
        {audioUrl && !isRecording && (<div className="w-full mb-4 p-4 rounded-lg bg-white border border-gray-200 shadow-xs text-left animate-fadeIn">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#a6192e]"/>
                <span>Nội dung bài nói của bạn (Transcript):</span>
              </label>
              <span className="text-[11px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                {wordCount} từ
              </span>
            </div>
            <p className="text-[11px] text-gray-500 mb-2">
              Bạn có thể kiểm tra và chỉnh sửa nội dung bên dưới nếu microphone nghe nhầm từ nào trước khi nộp bài:
            </p>
            <textarea value={transcript} onChange={(e) => handleTranscriptChange(e.target.value)} placeholder="Nội dung bạn nói bằng tiếng Anh sẽ xuất hiện ở đây. Nếu micro nhận diện chưa chuẩn, bạn có thể chỉnh sửa trực tiếp vào ô này trước khi nộp..." rows={4} className="w-full p-3 rounded-lg border border-gray-300 text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition font-sans leading-relaxed resize-none"/>
          </div>)}

        {/* Primary Actions */}
        <div className="flex items-center gap-3">
          {!isRecording && !audioUrl && (<button onClick={startRecording} disabled={disabled || isSubmitting} className="flex items-center gap-2 px-6 py-3 rounded-lg font-bold text-sm text-white bg-[#a6192e] hover:bg-[#871223] active:scale-95 shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wide">
              <Mic className="w-4 h-4"/>
              Bắt đầu ghi âm
            </button>)}

          {isRecording && (<button onClick={stopRecording} className="flex items-center gap-2 px-6 py-3 rounded-lg font-bold text-sm text-white bg-gray-900 hover:bg-black active:scale-95 shadow-sm transition animate-pulse uppercase tracking-wide">
              <Square className="w-4 h-4 fill-current"/>
              Dừng ghi âm
            </button>)}
        </div>
      </div>);
});
AudioRecorder.displayName = "AudioRecorder";
