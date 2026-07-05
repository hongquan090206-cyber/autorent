import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, // <--- Thêm hàm đăng ký của Firebase
    updateProfile,                  // <--- Thêm hàm cập nhật tên hiển thị
    signOut, 
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    deleteDoc, 
    updateDoc, 
    doc, 
    onSnapshot 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDHu_po5m27yEPNdDSslycLXx6w3lleNHY",
  authDomain: "manchester--united.firebaseapp.com",
  projectId: "manchester--united",
  storageBucket: "manchester--united.firebasestorage.app",
  messagingSenderId: "730305418254",
  appId: "1:730305418254:web:6b3d87b8f402d86311585f",
  measurementId: "G-QENVM16NYJ"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const currentPage = window.location.pathname.split("/").pop();
let currentUserInfo = null;

// 🛑 DANH SÁCH EMAIL CÓ QUYỀN ADMIN (Hãy điền email admin của bạn vào đây)
const ADMIN_EMAILS = ["quan26@gmail.com", "chuxe@gmail.com"];

// --- CHUYỂN ĐỔI GIAO DIỆN FORM ĐĂNG NHẬP / ĐĂNG KÝ ---
document.getElementById("go-to-register")?.addEventListener("click", () => {
    document.getElementById("login-box").classList.add("hidden");
    document.getElementById("register-box").classList.remove("hidden");
});
document.getElementById("go-to-login")?.addEventListener("click", () => {
    document.getElementById("register-box").classList.add("hidden");
    document.getElementById("login-box").classList.remove("hidden");
});

// --- PHÂN QUYỀN VÀ KIỂM TRA ĐĂNG NHẬP CHẶT CHẼ ---
onAuthStateChanged(auth, (user) => {
    currentUserInfo = user; 
    const navAuth = document.getElementById("nav-auth") || document.getElementById("nav-auth-2");
    
    if (user) {
        const isAdmin = ADMIN_EMAILS.includes(user.email);
        const displayName = user.displayName || user.email.split('@')[0];
        
        if (navAuth) {
            navAuth.innerHTML = `
                <span class="text-xs text-gray-400">Xin chào, <b class="text-red-400">${displayName}</b> ${isAdmin ? '(Admin)' : '(Khách)'}</span>
                ${isAdmin ? '<a href="admin.html" class="text-xs text-green-400 font-bold hover:underline">Quản Trị</a>' : ''}
                <button id="logout-trigger" class="bg-gray-800 text-xs px-3 py-1.5 rounded-lg text-white">Đăng xuất</button>
            `;
            document.getElementById("logout-trigger")?.addEventListener("click", () => signOut(auth));
        }

        // BẢO VỆ TRANG ADMIN: Nếu khách cố tình vào admin.html -> Đá bay về trang chủ
        if (currentPage === "admin.html" && !isAdmin) {
            alert("Tài khoản của bạn là tài khoản Khách, không có quyền truy cập khu vực Quản trị!");
            window.location.href = "index.html";
        }
    } else {
        if (navAuth) {
            navAuth.innerHTML = `<a href="login.html" class="bg-red-600 hover:bg-red-700 text-xs font-bold px-4 py-2 rounded-xl transition text-white">Đăng ký / Đăng nhập</a>`;
        }
        if (currentPage === "admin.html") window.location.href = "login.html";
    }
});

// --- XỬ LÝ ĐĂNG KÝ TÀI KHOẢN MỚI CHO KHÁCH HÀNG ---
document.getElementById("register-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("reg-name").value;
    const email = document.getElementById("reg-email").value;
    const password = document.getElementById("reg-password").value;

    createUserWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            // Cập nhật họ tên của Khách vào hồ sơ Firebase công khai
            updateProfile(userCredential.user, { displayName: name })
                .then(() => {
                    alert("Đăng ký tài khoản khách thành công! Hệ thống tự động đăng nhập.");
                    window.location.href = "index.html";
                });
        })
        .catch(err => alert("Lỗi đăng ký: " + err.message));
});

// --- XỬ LÝ ĐĂNG NHẬP CHUNG ---
document.getElementById("login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    signInWithEmailAndPassword(auth, email, password)
        .then(() => {
            alert("Đăng nhập thành công!");
            if (ADMIN_EMAILS.includes(email)) {
                window.location.href = "admin.html"; // Admin thì vào trang quản trị
            } else {
                window.location.href = "index.html"; // Khách thì giữ ở trang chủ
            }
        })
        .catch(err => alert("Sai tài khoản hoặc mật khẩu: " + err.message));
});

const googleProvider = new GoogleAuthProvider();
document.getElementById("btn-google-login")?.addEventListener("click", () => {
    signInWithPopup(auth, googleProvider)
        .then((result) => {
            alert("Đăng nhập Google thành công!");
            if (ADMIN_EMAILS.includes(result.user.email)) {
                window.location.href = "admin.html";
            } else {
                window.location.href = "index.html";
            }
        })
        .catch(err => alert("Lỗi: " + err.message));
});

document.getElementById("btn-logout")?.addEventListener("click", () => {
    signOut(auth).then(() => window.location.href = "index.html");
});

// --- LẮNG NGHE DỮ LIỆU CƠ SỞ DỮ LIỆU ---
let carsCache = [];

onSnapshot(collection(db, "cars"), (snapshot) => {
    carsCache = [];
    snapshot.forEach(doc => carsCache.push({ id: doc.id, ...doc.data() }));
    if (carsCache.length === 0) carsCache = generateMockData();

    renderHomepage();
    renderListingsPage();
    renderAdminPage();
});

if (currentPage === "admin.html") {
    onSnapshot(collection(db, "bookings"), (snapshot) => {
        const tbodyBookings = document.getElementById("admin-bookings-body");
        if (!tbodyBookings) return;
        tbodyBookings.innerHTML = "";
        
        if (snapshot.empty) {
            tbodyBookings.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-gray-500 text-xs">Hiện tại chưa có khách hàng nào gửi yêu cầu đặt xe trực tuyến.</td></tr>`;
            return;
        }

        snapshot.forEach(docSnap => {
            const booking = docSnap.data();
            const bookingId = docSnap.id;
            tbodyBookings.innerHTML += `
                <tr class="hover:bg-[#1b1f32]/20 transition text-gray-300">
                    <td class="p-3.5 font-semibold text-white">${booking.customerName}</td>
                    <td class="p-3.5 text-xs text-gray-400">${booking.customerEmail}</td>
                    <td class="p-3.5 text-red-400 font-medium">${booking.carName}</td>
                    <td class="p-3.5 font-bold text-green-400">$${booking.carPrice}/ngày</td>
                    <td class="p-3.5 text-center">
                        <button data-id="${bookingId}" class="btn-approve-booking bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded-xl transition">Xóa / Duyệt đơn</button>
                    </td>
                </tr>
            `;
        });

        document.querySelectorAll(".btn-approve-booking").forEach(btn => {
            btn.addEventListener("click", async (e) => {
                const id = e.target.getAttribute("data-id");
                if (confirm("Xác nhận đã xử lý xong yêu cầu đặt xe này của khách hàng?")) {
                    await deleteDoc(doc(db, "bookings", id));
                    alert("Đã hoàn tất xử lý đơn hàng!");
                }
            });
        });
    });
}

function renderHomepage() {
    const grid = document.getElementById("featured-cars");
    if (!grid) return;
    grid.innerHTML = "";
    carsCache.slice(0, 6).forEach(car => { grid.innerHTML += createCarCardHTML(car); });
    bindDetailEvents();
}

function renderListingsPage() {
    const grid = document.getElementById("listings-grid");
    if (!grid) return;
    
    const filterFunc = () => {
        const keyword = document.getElementById("search-box")?.value.toLowerCase() || "";
        const allCheck = document.getElementById("filter-all")?.checked;
        let selectedTypes = [];
        document.querySelectorAll(".type-filter").forEach(cb => { if(cb.checked) selectedTypes.push(cb.value); });

        grid.innerHTML = "";
        carsCache.filter(car => {
            const matchKey = car.name.toLowerCase().includes(keyword);
            const matchType = allCheck || selectedTypes.length === 0 || selectedTypes.includes(car.category);
            return matchKey && matchType;
        }).forEach(car => { grid.innerHTML += createCarCardHTML(car); });
        bindDetailEvents();
    };

    document.getElementById("search-box")?.addEventListener("input", filterFunc);
    document.getElementById("filter-all")?.addEventListener("change", (e) => {
        if(e.target.checked) document.querySelectorAll(".type-filter").forEach(cb => cb.checked = false);
        filterFunc();
    });
    document.querySelectorAll(".type-filter").forEach(cb => cb.addEventListener("change", () => {
        if(cb.checked) document.getElementById("filter-all").checked = false;
        filterFunc();
    }));
    filterFunc();
}

function createCarCardHTML(car) {
    let statusText = "Sẵn Sàng";
    let statusClass = "bg-green-600";
    if (car.status === "delivered") { statusText = "Đã Giao"; statusClass = "bg-amber-600"; }
    else if (car.status === "maintenance") { statusText = "Bảo Trì"; statusClass = "bg-red-600"; }
    
    return `
        <div class="bg-[#141724] border border-gray-800/80 rounded-2xl p-4 flex flex-col justify-between relative shadow-lg">
            <span class="absolute top-6 left-6 ${statusClass} text-white text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wide z-10">${statusText}</span>
            <div class="w-full h-44 rounded-xl overflow-hidden mb-4 bg-gray-900 relative">
                <img src="${car.image}" alt="${car.name}" class="w-full h-full object-cover object-center absolute inset-0">
            </div>
            <div>
                <h3 class="text-base font-bold text-white truncate mb-4">${car.name}</h3>
                <div class="flex justify-between items-center border-t border-gray-800/60 pt-3">
                    <div><span class="text-xl font-extrabold text-red-500">$${car.price}</span><span class="text-xs text-gray-500">/ngày</span></div>
                    <button data-id="${car.id}" class="btn-detail bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition">Chi tiết</button>
                </div>
            </div>
        </div>
    `;
}

function bindDetailEvents() {
    document.querySelectorAll(".btn-detail").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const id = e.target.getAttribute("data-id");
            const car = carsCache.find(c => c.id === id);
            if (car) openModal(car);
        });
    });
}

function openModal(car) {
    const modal = document.getElementById("detail-modal");
    const content = document.getElementById("modal-content");
    if (!modal || !content) return;

    content.innerHTML = `
        <div class="w-full h-64 md:h-72 bg-gray-900 relative">
            <img src="${car.image}" class="w-full h-full object-cover object-center absolute inset-0">
        </div>
        <div class="p-6 bg-[#141724]">
            <h2 class="text-2xl font-extrabold text-white mb-1">${car.name}</h2>
            <p class="text-xs text-red-500 font-bold uppercase mb-4">${car.category || 'Premium Car'}</p>
            <div class="grid grid-cols-2 gap-4 mb-6 text-sm">
                <div class="bg-[#1b1f32] p-3 rounded-xl"><p class="text-xs text-gray-500 mb-1">Giá Thuê</p><p class="font-bold text-red-500 text-lg">$${car.price}/ngày</p></div>
                <div class="bg-[#1b1f32] p-3 rounded-xl"><p class="text-xs text-gray-500 mb-1">Tình Trạng Kho</p><p class="font-bold text-green-400">${car.status === 'delivered' ? 'Đã giao khách' : car.status === 'maintenance' ? 'Đang bảo trì' : 'Đang sẵn sàng'}</p></div>
            </div>
            <button id="submit-booking-trigger" data-id="${car.id}" data-name="${car.name}" data-price="${car.price}" class="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition">
                Gửi Yêu Cầu Thuê Xe
            </button>
        </div>
    `;
    modal.classList.remove("hidden");

    document.getElementById("submit-booking-trigger")?.addEventListener("click", async (e) => {
        if (!currentUserInfo) {
            alert("Vui lòng đăng nhập hệ thống trước khi thực hiện đặt xe!");
            window.location.href = "login.html";
            return;
        }

        const carId = e.target.getAttribute("data-id");
        const carName = e.target.getAttribute("data-name");
        const carPrice = e.target.getAttribute("data-price");

        try {
            await addDoc(collection(db, "bookings"), {
                carId: carId,
                carName: carName,
                carPrice: carPrice,
                customerName: currentUserInfo.displayName || currentUserInfo.email.split('@')[0],
                customerEmail: currentUserInfo.email,
                createdAt: new Date().toISOString()
            });
            alert(`Yêu cầu thuê xe [${carName}] của bạn đã được gửi thành công đến hệ thống quản trị Admin!`);
            modal.classList.add("hidden");
        } catch (err) {
            alert("Lỗi khi đặt xe: " + err.message);
        }
    });
}

document.getElementById("close-modal")?.addEventListener("click", () => document.getElementById("detail-modal").classList.add("hidden"));

function renderAdminPage() {
    const tbody = document.getElementById("admin-table-body");
    if (!tbody) return;
    tbody.innerHTML = "";

    carsCache.forEach(car => {
        let statusBadgeClass = "bg-green-600/20 text-green-400 border border-green-500/30";
        if (car.status === "delivered") statusBadgeClass = "bg-amber-600/20 text-amber-500 border border-amber-500/30";
        else if (car.status === "maintenance") statusBadgeClass = "bg-red-600/20 text-red-400 border border-red-500/30";

        tbody.innerHTML += `
            <tr class="hover:bg-[#1b1f32]/30 transition">
                <td class="p-3"><img src="${car.image}" class="w-16 h-10 object-cover rounded-lg bg-gray-900 border border-gray-800"></td>
                <td class="p-3 font-semibold text-white"><div class="truncate max-w-[180px]">${car.name}</div></td>
                <td class="p-3">
                    <select data-id="${car.id}" class="select-status-change bg-[#1b1f32] text-sm rounded-xl px-3 py-2 outline-none w-full cursor-pointer transition font-medium ${statusBadgeClass.split(' ')[1]}">
                        <option value="available" ${car.status === 'available' || !car.status ? 'selected' : ''}>🟢 Sẵn Sàng</option>
                        <option value="delivered" ${car.status === 'delivered' ? 'selected' : ''}>🟠 Đã Giao</option>
                        <option value="maintenance" ${car.status === 'maintenance' ? 'selected' : ''}>🔴 Bảo Trì</option>
                    </select>
                </td>
                <td class="p-3 text-center">
                    <button data-id="${car.id}" class="btn-delete bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white p-2 rounded-xl transition text-xs"><i class="fa-solid fa-trash-can"></i></button>
                </td>
            </tr>
        `;
    });

    document.querySelectorAll(".select-status-change").forEach(selectElement => {
        selectElement.addEventListener("change", async (e) => {
            const id = e.target.getAttribute("data-id");
            const selectedStatus = e.target.value;
            if (id.startsWith("mock-")) { alert("Vui lòng thêm xe thật để thử nghiệm dữ liệu!"); return; }
            await updateDoc(doc(db, "cars", id), { status: selectedStatus });
        });
    });

    document.querySelectorAll(".btn-delete").forEach(btn => {
        btn.addEventListener("click", async (e) => {
            const id = e.currentTarget.getAttribute("data-id");
            if (id.startsWith("mock-")) { alert("Không thể xóa xe mẫu!"); return; }
            if (confirm("Xóa mẫu xe này khỏi gara kho?")) await deleteDoc(doc(db, "cars", id));
        });
    });
}

document.getElementById("add-car-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        await addDoc(collection(db, "cars"), {
            name: document.getElementById("car-name").value,
            category: document.getElementById("car-cat").value,
            price: document.getElementById("car-price").value,
            image: document.getElementById("car-image").value,
            status: "available"
        });
        alert("Đăng tải xe lên kho thành công!");
        document.getElementById("add-car-form").reset();
    } catch (err) { alert("Lỗi: " + err.message); }
});

function generateMockData() {
    const cars = ["Mercedes G63 AMG", "Porsche 911 Carrera", "Range Rover Velar", "Audi A8 Luxury", "BMW M4 Coupe", "Lamborghini Huracan", "Tesla Model S"];
    const cats = ["SUV", "Sports", "SUV", "Sedan", "Sports", "Sports", "Sedan"];
    const prices = [250, 300, 180, 220, 240, 450, 190];
    const images = [
        "https://www.mercedes-benz.com.vn/content/dam/hq/passengercars/cars/g-class/w465-pi/amg/spa-highlights/02-2026/images/mercedes-amg-g-class-w465-spa-highlights-amg-performance-package-2400x2400-02-2026.jpg?im=Resize,width=1014",
        "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?w=600",
        "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=600",
        "https://images.unsplash.com/photo-1603386329225-868f9b1ee6c9?w=600",
        "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600",
        "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=600",
        "https://images.unsplash.com/photo-1617788138017-80ad40651399?w=600"
    ];
    return cars.map((name, i) => ({ id: `mock-${i}`, name, category: cats[i], price: prices[i], image: images[i], status: i % 3 === 0 ? "delivered" : "available" }));
}