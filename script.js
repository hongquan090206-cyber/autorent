// Ẩn/hiển thị chatbox
function toggleChat() {
    const chatBox = document.getElementById('chatBox');
    if (chatBox.style.display === 'none' || chatBox.style.display === '') {
        chatBox.style.display = 'flex';
    } else {
        chatBox.style.display = 'none';
    }
}

// Xử lý gửi tin nhắn
function sendMessage() {
    const input = document.getElementById('chatInput');
    const messageText = input.value.trim();
    
    if (messageText === '') return;

    const chatBody = document.getElementById('chatBody');

    // 1. Tạo tin nhắn của khách hàng
    const userMsg = document.createElement('div');
    userMsg.className = 'message user-msg';
    userMsg.innerText = messageText;
    chatBody.appendChild(userMsg);

    // Xóa nội dung input và cuộn xuống dưới cùng
    input.value = '';
    chatBody.scrollTop = chatBody.scrollHeight;

    // 2. Giả lập phản hồi tự động của hệ thống thuê xe sau 1 giây
    setTimeout(() => {
        const botMsg = document.createElement('div');
        botMsg.className = 'message bot-msg';
        
        // Trả lời dựa trên từ khóa đơn giản
        if (messageText.toLowerCase().includes('giá') || messageText.toLowerCase().includes('bao nhiêu')) {
            botMsg.innerText = "Dạ, giá thuê xe bên em dao động từ 600k/ngày (xe 4 chỗ) đến 1tr2/ngày (xe 7 chỗ SUV). Anh/chị muốn thuê dòng xe nào ạ?";
        } else if (messageText.toLowerCase().includes('thủ tục') || messageText.toLowerCase().includes('cần gì')) {
            botMsg.innerText = "Thủ tục thuê xe tự lái cần có: CCCD gắn chíp, Bằng lái xe B2 trở lên và tài sản thế chấp (xe máy hoặc tiền mặt 15 triệu) ạ.";
        } else {
            botMsg.innerText = "Cảm ơn anh/chị đã để lại tin nhắn. Nhân viên tư vấn xe sẽ liên hệ trực tiếp qua số điện thoại của mình trong ít phút ạ!";
        }

        chatBody.appendChild(botMsg);
        chatBody.scrollTop = chatBody.scrollHeight;
    }, 1000);
}

// Gửi tin nhắn khi nhấn phím Enter
function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}