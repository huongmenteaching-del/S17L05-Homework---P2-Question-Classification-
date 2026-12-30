# TOEIC Listening Part 2 — Listen · Identify · Respond

Website luyện 5 đề, 125 câu (Questions 7–31), gồm 2 lượt nghe trên mỗi câu:

1. **Listening 1:** Phát file MP3 chỉ chứa câu hỏi, yêu cầu chọn **đúng 1 trong 3 phân loại**. Với WH-questions, nhãn đi vào chi tiết (Who / Where / When / Why / How long / How often / ...), không có đáp án chung chung "WH-question".
2. **Listening 2:** Phát file gốc (câu hỏi + 3 responses), học viên chọn **A/B/C**.

Hai loại điểm được chấm riêng. Báo cáo học viên gửi tới Teacher Dashboard dùng Netlify Blobs. Đăng nhập dashboard bằng `TEACHER_PIN`, học viên nhập `ROOM_CODE`.

## QUAN TRỌNG: TRẠNG THÁI DỮ LIỆU

- **Đủ 125 MP3 gốc**, gồm T01–T05, Q07–Q31.
- **Đủ 125 MP3 câu hỏi tách tự động** dựa vào khoảng lặng, chưa thể kiểm tra bằng transcript; GV nghe soát từng câu trong Teacher Dashboard trước khi giao học viên.
- **Chưa có answer key, question type và distractors được xác minh**: Hệ thống KHÔNG bịa đáp án. Ban đầu các đề hiển thị `0/25 configured` và chỉ có giáo viên truy cập màn hình tạo key. Sau khi giáo viên nhập xong 25 câu trong đề, học viên mới bắt đầu được đề đó.
- Giáo viên chọn chính xác 1 loại câu hỏi, 2 distractors có kiểm soát, và key A/B/C. Có tính năng Suggest confusing options, nhưng cần kiểm tra thủ công để tránh trùng đáp án đúng. Giáo viên có thể đối chiếu với incorrect responses trong audio.
- Có thể nhập CSV hàng loạt theo mẫu tải trong Teacher Dashboard. Mẫu gồm 125 dòng.

## Deploy GitHub -> Netlify

**Không nên kéo ZIP trực tiếp vào Netlify Drop** nếu muốn Teacher Dashboard lưu bài, vì website có serverless functions. Nên dùng GitHub Git Deploy như website trước.

1. Giải nén ZIP.
2. Tạo một repository **mới** trên GitHub để tránh làm hỏng website TOEIC Part 2 trước đó. Upload nội dung **bên trong thư mục** gồm `public`, `netlify`, `package.json`, `netlify.toml`, `build.mjs`, `README_VI.md`. Không cần upload `build_audio.py`, `make_manifest.py` nếu đã có tất cả MP3; tuy nhiên có thể để nguyên.
3. Netlify -> Add new app / Import from Git -> GitHub -> chọn repository vừa tạo.
4. Build command: `npm run build`, publish directory: `dist`. `netlify.toml` đã định nghĩa hai trường này.
5. Netlify -> Project configuration/Manage -> **Keys and secrets**: đặt hai biến môi trường:
   - `ROOM_CODE`: mã phòng do giáo viên tự chọn (không cần bảo mật mạnh như mật khẩu).
   - `TEACHER_PIN`: mật khẩu giáo viên mạnh, tối thiểu 12 kí tự. Không gửi cho học viên. Scope nên có `Functions`, `Runtime`, `Builds` nếu cần.
6. Deploy production. Mở link Netlify đã cấp. Chọn **Teacher dashboard**, nhập PIN.
7. Nghe thử 2 audio của từng câu; cài đúng **question type**, 2 distractors, A/B/C và Save. Khi đề đạt 25/25 configured, học viên có thể vào đề đó.
8. Gửi cho học viên public link + `ROOM_CODE`. Chọn tên + đề. Hoàn thành đủ 25 câu, kết quả sẽ hiển thị ngay nếu key đầy đủ. Teacher dashboard -> Student submissions để xem các bài đã nộp hoặc đang làm, export CSV.

## Lưu ý về Netlify Blobs

- Blobs được tạo trên **site mới**, tách biệt với Blobs của website TOEIC Part 2 cũ. Không làm thay đổi dữ liệu cũ.
- Để duy trì dữ liệu học viên, không tạo site khác hoặc xóa app khi redeploy.
- Với lớp rất lớn đồng thời, cần cân nhắc database chuyên dụng (Netlify DB) nếu tần suất ghi cập nhật lớn. Bản này phù hợp bài tập lớp quy mô vừa/nhỏ.
- Để xem thay đổi điểm sau khi chỉnh key, nhấn **Recalculate all scores** trong Teacher Dashboard.

## Cấu trúc dữ liệu

- `public/audio/full`: 125 file MP3 gốc được đặt lại tên thống nhất.
- `public/audio/questions`: 125 đoạn MP3 chỉ câu hỏi, cắt tự động.
- `public/cut_review.json`: timestamps cắt để đối chiếu.
- `public/manifest.json`: 5 đề, danh sách các loại câu hỏi và gợi ý distractors.
- `netlify/functions/api.mjs`: xác thực PIN và mã phòng, cấu hình đáp án, ghi/đọc dữ liệu Netlify Blobs, chấm điểm.

## Các kiểu gây nhầm lẫn

Danh mục gồm 22 nhóm cơ bản và **các nhóm phụ mở rộng** của WH-questions như How many/How much/How long/How often/What time; dạng chính không bao giờ bị ghi chung là WH-question. Gợi ý nhầm When/Where, How long/How soon, Who/Whose, What/Which có sẵn. Giáo viên có thể tự đổi distractors theo **response sai trong audio**.

## Bảo mật lưu ý

Dashboard dùng PIN và mã phòng, phù hợp bài tập lớp học nhỏ, không thay thế hệ thống tài khoản giáo viên/học viên cấp doanh nghiệp. Học viên không được truy cập đáp án trước khi hoàn thành. Không đưa thông tin mật vào `public/` hay GitHub repository.
