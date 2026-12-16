# ViMath — Danh mục toán học AI tiếng Việt

Dai-Long Ngo-Hoàng (Long Ngo). Dữ liệu nguồn: [OpenAI Math](https://github.com/openai/math), Apache-2.0. Đây là lớp trình bày, biên tập và theo dõi độc lập; không sửa các bản thảo, các chứng minh Lean hoặc lịch sử gốc. ViMath không xác nhận tính đúng của các định lý.

## Tình trạng snapshot 16/12/2026

Commit nguồn `d8a83e95f2784780115951f4e26343f0de305676`: 752 bản thảo, 380 nhóm, 17 lĩnh vực; 46 hồ sơ tiếng Việt biên tập sẵn. Bài còn lại có nguyên văn và công cụ dịch máy EN→VI theo trang/hồ sơ trên trình duyệt hỗ trợ Translator API. Dịch máy không phải bản dịch toán học đã hiệu đính và có thể cần tải gói ngôn ngữ. Không biến các hướng ứng dụng gợi ý thành tuyên bố hiệu năng hay hiệu quả tài chính.

## Tính năng
- Danh mục và tìm kiếm; bộ lọc ngành, hồ sơ Lean, bản Việt hóa và theo dõi; sắp thứ tự ngày phiên bản.
- Tóm tắt theo chuẩn, phát biểu/kết quả, liên kết PDF, kiểm chứng, công nhận độc lập, ứng dụng, cách tái lập, bản gốc và nhật ký.
- Nhóm 385: 1 PDF khớp mã danh mục Lean; chứng minh Beal/Fermat khác chứng minh PDF. Ba bài đồng hành không được bao phủ bởi phạm vi Lean ngày công bố. Kiểm chứng bình duyệt và giải thưởng là việc riêng biệt.
- Lịch sử công bố/sửa/rút theo nguồn; không nhầm ngày thư mục với ngày đăng tạp chí. Link PDF được ghim theo commit nguồn trong bản đóng gói.
- Nhật ký localStorage, xuất JSON, không có máy chủ lưu dữ liệu cá nhân.

## Chạy và phát hành
Cài Node.js >= 22, từ thư mục repository chạy:

```sh
node --check vimath.js
node --check vimath-parser.js
node scripts/build-vimath.cjs --snapshot
python -m http.server 8080 --directory _site
```

Mở http://localhost:8080. Lệnh không cần mô hình AI; đóng gói snapshot đã có. Lệnh `node scripts/build-vimath.cjs` lấy bốn tệp danh mục từ cùng SHA của OpenAI Math, xác thực số bản thảo/nhóm, phân loại, mã trùng, ngày và PDF rồi tạo thư mục _site. Tệp nguồn giữ nguyên; bản biên tập có khóa đường dẫn phiên bản, không tự dùng lại bản Việt hóa cũ cho PDF mới.

GitHub Settings → Pages → Build and deployment → Source **GitHub Actions**. Workflow `vimath-pages.yml` chạy khi push tệp giao diện, thủ công hoặc 02:15 UTC mỗi ngày (09:15 Việt Nam). Nếu phân tích nguồn lỗi, workflow dừng trước khi triển khai. Không tự kết luận có chứng minh mới hay xác nhận bình duyệt. Không tải lên 1 GB PDF/Lean; chỉ xuất bản danh mục, giao diện và giấy phép. Theo dõi kết quả chạy trong Actions, link deploy trong môi trường github-pages. Gói vimath-site-review (14 ngày) chứa trọn website kiểm nghiệm ngay cả khi chưa bật Pages; giải nén rồi chạy HTTP server tại thư mục giải nén.

## Phạm vi Lean
Nhãn “Có mục Lean trùng PDF” chỉ là phép khớp chính xác đường dẫn với `formalization.yaml`; không đồng nghĩa toàn bộ bản thảo hoặc mọi hệ quả được formalize. Nhãn cấp nhóm không dùng làm bằng chứng cấp bài. Không chạy Lean/Comparator khi build trình bày. Bài rút có thông báo trong history.md. Nguồn OpenAI là dữ liệu nghiên cứu thô. Luôn đọc README/PDF/Lean liên quan, kiểm tra giả thiết, kiểm tra `sorry`, axiom và bản sửa.

## Biên tập dài hạn
Bổ sung tiếng Việt đã hiệu đính vào `vimath-editorial.json` theo đúng đường dẫn PDF nguồn. Mỗi mục: title, summary, application. Không tự dịch lại công thức hoặc đổi định lý. Kiểm tra độc lập mới được thêm sau khi có nguồn có thể truy xuất. Tài liệu dịch máy và các thảo luận ứng dụng không phải xác nhận khoa học.

Các file gốc OpenAI giữ nguyên giấy phép Apache-2.0, cung cấp [LICENSE](LICENSE) và nguồn gốc. 
