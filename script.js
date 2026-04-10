import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, doc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// 1. إعدادات Firebase
const firebaseConfig = {
    apiKey: "AIzaSyCW4TMbbcwnpz1CwQ2h9VFiykqnjGbpnvQ",
    authDomain: "jori-site.firebaseapp.com",
    projectId: "jori-site",
    storageBucket: "jori-site.appspot.com",
    messagingSenderId: "344188950393",
    appId: "1:344188950393:web:c923134435778c62f541a8"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// تهيئة EmailJS
(function() {
    if (typeof emailjs !== 'undefined') {
        emailjs.init("NIn8p0O8yZ0062-8w");
    }
})();

// --- 🔐 نظام الحسابات وإدارة النوافذ ---
window.openAuthModal = () => {
    const modal = document.getElementById('auth-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    }
};

window.closeAuthModal = () => {
    const modal = document.getElementById('auth-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
};

window.toggleAuthMode = () => {
    const title = document.getElementById('auth-title');
    const btn = document.getElementById('auth-submit-btn');
    if (title && btn) {
        if (title.innerText === "تسجيل الدخول") {
            title.innerText = "إنشاء حساب جديد";
            btn.innerText = "إنشاء الحساب";
        } else {
            title.innerText = "تسجيل الدخول";
            btn.innerText = "دخول";
        }
    }
};

// --- 🔄 مراقبة حالة المستخدم وتحديث الواجهة ---
onAuthStateChanged(auth, (user) => {
    const adminBtn = document.getElementById('admin-icon-btn');
    const authBtn = document.getElementById('auth-header-btn');
    const lockMsg = document.getElementById('free-trial-lock-message');

    if (user) {
        if (authBtn) {
            authBtn.innerText = "تسجيل الخروج";
            authBtn.onclick = async () => { 
                await signOut(auth); 
                window.location.reload(); 
            };
        }
        if (lockMsg) lockMsg.classList.add('hidden');
        
        if (user.email === "nllio1721@gmail.com") {
            if (adminBtn) {
                adminBtn.classList.remove('hidden');
                adminBtn.style.display = 'flex';
                adminBtn.onclick = () => document.getElementById('admin-dashboard')?.classList.remove('hidden');
            }
        }
        // تشغيل المحتوى المحمي
        listenToVideos();
        listenToQuizzes();
    } else {
        if (authBtn) {
            authBtn.innerText = "تسجيل الدخول";
            authBtn.onclick = () => window.openAuthModal();
        }
        if (adminBtn) adminBtn.style.display = "none";
        if (lockMsg) lockMsg.classList.remove('hidden');
        
        document.getElementById('episodes-display').innerHTML = `<p class="text-center opacity-50 py-10">يرجى تسجيل الدخول لمشاهدة المحتوى</p>`;
        document.getElementById('quizzes-display').innerHTML = `<p class="text-center opacity-50 py-10">يرجى تسجيل الدخول للمشاركة في الاختبارات</p>`;
    }

    // دوال تعمل بشكل دائم
    listenToAnnouncements();
    listenToHonorsAndStars();
    listenToResults();
    listenToReviews(); // استماع لمراجعات المتدربات
});

// --- 🖱️ معالجة تسجيل الدخول والاشتراك ---
document.addEventListener('click', async (e) => {
    if (e.target && e.target.id === 'auth-submit-btn') {
        const email = document.getElementById('auth-email').value.trim();
        const password = document.getElementById('auth-password').value;
        const mode = document.getElementById('auth-title').innerText;

        if (!email || !password) return alert("يرجى ملء جميع الحقول المطلوبة ✨");

        const originalText = e.target.innerText;
        e.target.innerText = "جاري التحقق... ⏳";
        e.target.disabled = true;

        try {
            if (mode === "تسجيل الدخول") {
                await signInWithEmailAndPassword(auth, email, password);
                alert("تم تسجيل الدخول بنجاح");
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
                alert("تم إنشاء الحساب بنجاح");
            }
            window.closeAuthModal();
        } catch (error) {
            alert("فشل الإجراء: " + error.message);
        } finally {
            e.target.innerText = originalText;
            e.target.disabled = false;
        }
    }
});

// --- 💾 نظام حجز المواعيد ---
document.getElementById('booking-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!auth.currentUser) {
        alert("الحجز متاح فقط للأعضاء المسجلين");
        window.openAuthModal();
        return;
    }

    const btn = e.target.querySelector('button');
    btn.innerText = "جاري الإرسال...";
    btn.disabled = true;

    const bookingData = {
        name: document.getElementById('book_name').value,
        email: document.getElementById('book_email').value,
        phone: document.getElementById('country_code').value + document.getElementById('book_phone').value,
        time: document.getElementById('book_time').value,
        message: document.getElementById('book_msg').value,
        reschedule: document.getElementById('reschedule_accept').checked ? "نعم" : "لا",
        userId: auth.currentUser.uid,
        createdAt: serverTimestamp()
    };

    try {
        await emailjs.send('service_j7m5e38', 'template_q27v9sq', {
            from_name: bookingData.name,
            from_email: bookingData.email,
            phone: bookingData.phone,
            booking_time: bookingData.time,
            notes: bookingData.message,
            reschedule_status: bookingData.reschedule
        });
        await addDoc(collection(db, "consultations"), bookingData);
        alert("تم استلام طلب الحجز بنجاح");
        e.target.reset();
    } catch (err) {
        alert("حدث خطأ أثناء الإرسال");
    } finally {
        btn.innerText = "تأكيد حجز الموعد";
        btn.disabled = false;
    }
});

// --- 📢 إدارة الإعلانات ---
function listenToAnnouncements() {
    const container = document.getElementById('news-feed-container');
    if (!container) return;
    onSnapshot(query(collection(db, "announcements"), orderBy("createdAt", "desc")), (snap) => {
        container.innerHTML = "";
        snap.forEach(docSnap => {
            const d = docSnap.data();
            container.innerHTML += `
                <div class="bg-blue-600 text-white p-4 rounded-2xl mb-4 shadow-lg flex justify-between items-center">
                    <div><span class="font-bold">📢 ${d.title}:</span> <span class="text-sm">${d.description}</span></div>
                </div>`;
        });
    });
}

// --- 💎 إدارة لوحة الشرف ونجمات الأسبوع ---
function listenToHonorsAndStars() {
    const honorsList = document.getElementById('honors-list');
    const starDisplay = document.getElementById('weekly-star-display');
    
    onSnapshot(query(collection(db, "honors"), orderBy("createdAt", "desc")), (snap) => {
        if (honorsList) {
            honorsList.innerHTML = "";
            snap.forEach(docSnap => {
                const d = docSnap.data();
                honorsList.innerHTML += `
                    <div class="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 shadow-sm">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 bg-white rounded-full flex items-center justify-center">👤</div>
                            <span class="font-bold text-sm text-[#18202B]">${d.name}</span>
                        </div>
                        <span class="text-[10px] text-gray-400">طالبة متميزة</span>
                    </div>`;
            });
        }
    });

    onSnapshot(query(collection(db, "stars"), orderBy("createdAt", "desc")), (snap) => {
        if (starDisplay && !snap.empty) {
            const d = snap.docs[0].data();
            starDisplay.innerHTML = `
                <div class="relative w-24 h-24 mx-auto mb-4">
                    <div class="absolute inset-0 bg-yellow-400 rounded-full blur-xl opacity-20 animate-pulse"></div>
                    <div class="relative w-full h-full bg-gradient-to-tr from-yellow-400 to-yellow-200 rounded-full flex items-center justify-center text-3xl shadow-lg border-4 border-white">⭐</div>
                </div>
                <h3 class="font-bold text-lg text-[#18202B] mb-1">${d.name}</h3>
                <p class="text-xs text-yellow-600 font-bold uppercase tracking-widest">Star Of The Week</p>`;
        }
    });
}

// --- 🖼️ عرض نتائج العملاء ---
function listenToResults() {
    const container = document.getElementById('results-slider');
    if (!container) return;
    onSnapshot(query(collection(db, "results"), orderBy("createdAt", "desc")), (snap) => {
        container.innerHTML = "";
        snap.forEach(docSnap => {
            const d = docSnap.data();
            container.innerHTML += `
                <div class="min-w-[280px] h-[400px] bg-gray-100 rounded-[2rem] overflow-hidden border-4 border-white shadow-xl">
                    <img src="${d.imageUrl}" class="w-full h-full object-cover">
                </div>`;
        });
    });
}

// --- 📺 نظام الدروس (الفيديوهات) ---
function listenToVideos() {
    const container = document.getElementById('episodes-display');
    if (!container) return;
    onSnapshot(query(collection(db, "videos"), orderBy("createdAt", "desc")), (snap) => {
        container.innerHTML = "";
        snap.forEach(docSnap => {
            const d = docSnap.data();
            container.innerHTML += `
                <div class="bg-white p-4 rounded-[2.5rem] shadow-sm border border-gray-100">
                    <div class="aspect-video bg-gray-200 rounded-[2rem] mb-4 overflow-hidden shadow-inner">
                        <iframe src="${d.url}" class="w-full h-full" frameborder="0" allowfullscreen></iframe>
                    </div>
                    <h4 class="font-bold text-[#18202B] px-2 text-sm">${d.title}</h4>
                </div>`;
        });
    });
}

// --- ❓ نظام الاختبارات (الكويزات) ---
function listenToQuizzes() {
    const container = document.getElementById('quizzes-display');
    if (!container) return;
    onSnapshot(query(collection(db, "quizzes"), orderBy("createdAt", "desc")), (snap) => {
        container.innerHTML = "";
        snap.forEach(docSnap => {
            const d = docSnap.data();
            const id = docSnap.id;
            let optionsHtml = d.options.map((opt, i) => `
                <button onclick="window.checkAnswer('${id}', ${i}, ${d.correctIndex}, this)" 
                    class="quiz-option-btn w-full text-right p-4 mb-2 bg-gray-50 rounded-2xl border border-gray-100 shadow-sm text-sm transition-all hover:bg-gray-100">
                    ${opt}
                </button>`).join("");

            container.innerHTML += `
                <div class="bg-white p-6 rounded-[2.5rem] shadow-md mb-6 border border-purple-50">
                    <p class="font-bold text-[#18202B] mb-4">❓ ${d.question}</p>
                    <div id="quiz-box-${id}">${optionsHtml}</div>
                    <div id="feedback-${id}" class="mt-4 text-center font-bold hidden p-3 rounded-xl"></div>
                </div>`;
        });
    });
}

window.checkAnswer = (id, selected, correct, btn) => {
    const feedback = document.getElementById(`feedback-${id}`);
    const box = document.getElementById(`quiz-box-${id}`);
    const buttons = box.querySelectorAll('button');

    buttons.forEach(b => b.disabled = true);
    feedback.classList.remove('hidden');

    if (selected === correct) {
        btn.classList.add('bg-green-100', 'border-green-500', 'text-green-700');
        feedback.innerText = "إجابة صحيحة ✅";
        feedback.classList.add('bg-green-50', 'text-green-600');
    } else {
        btn.classList.add('bg-red-100', 'border-red-500', 'text-red-700');
        feedback.innerText = "إجابة خاطئة ❌";
        feedback.classList.add('bg-red-50', 'text-red-600');
    }
};

// --- 💬 نظام تجارب المتدربات (جديد) ---
window.publishReview = async () => {
    const name = document.getElementById('rev_name').value;
    const track = document.getElementById('rev_track').value;
    const text = document.getElementById('rev_text').value;

    if(!name || !text || !track) return alert("لطفاً أكملي بيانات تجربتك ✨");

    try {
        await addDoc(collection(db, "reviews"), {
            name: name,
            track: track,
            text: text,
            createdAt: serverTimestamp()
        });
        alert("تم نشر تجربتك بنجاح، شكراً لثقتك! ❤️");
        document.getElementById('rev_name').value = "";
        document.getElementById('rev_text').value = "";
    } catch (e) {
        alert("حدث خطأ أثناء النشر");
    }
}

function listenToReviews() {
    const container = document.getElementById('reviews-display');
    if (!container) return;
    onSnapshot(query(collection(db, "reviews"), orderBy("createdAt", "desc")), (snap) => {
        container.innerHTML = "";
        snap.forEach(docSnap => {
            const d = docSnap.data();
            container.innerHTML += `
                <div class="bg-white/50 p-4 rounded-2xl border border-black/5 shadow-sm text-right">
                    <p class="font-black text-sm text-[#18202B]">${d.name} <span class="text-[10px] text-blue-600 font-normal">(${d.track})</span></p>
                    <p class="text-xs mt-2 text-gray-700 leading-relaxed">${d.text}</p>
                </div>`;
        });
    });
}
// --- 📢 دالة إضافة إعلان جديد ---
window.adminAddAnnouncement = async () => {
    const title = document.getElementById('admin-ann-title').value;
    const desc = document.getElementById('admin-ann-desc').value;

    if (!title || !desc) return alert("لطفاً اكتبي عنوان وتفاصيل الإعلان 📢");

    try {
        await addDoc(collection(db, "announcements"), {
            title: title,
            description: desc,
            createdAt: serverTimestamp()
        });
        alert("تم نشر الإعلان بنجاح! 🚀");
        document.getElementById('admin-ann-title').value = "";
        document.getElementById('admin-ann-desc').value = "";
    } catch (e) {
        alert("فشل نشر الإعلان، تأكدي من الصلاحيات");
    }
};
// --- 🛠️ دوال المسح العامة ---
window.deleteEntry = async (col, id) => {
    if (confirm("سيتم الحذف نهائياً، هل أنت متأكد؟")) {
        try {
            await deleteDoc(doc(db, col, id));
            alert("تم الحذف");
        } catch (e) {
            alert("حدث خطأ أثناء الحذف");
        }
    }
};
