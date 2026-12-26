package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.exception.BadRequestException;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.parsers.ParserConfigurationException;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.SAXException;

/** Đọc trang tính đầu tiên của file .xlsx hoặc .csv thành các dòng chữ, không cần thư viện ngoài. */
final class SheetReader {

    /** Giới hạn dung lượng sau giải nén của mỗi phần, chống file nén phình to. */
    private static final int MAX_PART_BYTES = 5 * 1024 * 1024;
    private static final int MAX_COLUMNS = 100;

    private SheetReader() {
    }

    static List<List<String>> read(String fileName, byte[] content) {
        String name = fileName == null ? "" : fileName.toLowerCase(Locale.ROOT);
        try {
            if (name.endsWith(".xlsx")) {
                return readXlsx(content);
            }
            if (name.endsWith(".csv")) {
                return readCsv(new String(content, StandardCharsets.UTF_8));
            }
        } catch (IOException | SAXException | ParserConfigurationException | NumberFormatException
                | IndexOutOfBoundsException e) {
            throw new BadRequestException("Không đọc được file. Hãy lưu lại từ Excel dạng .xlsx hoặc CSV UTF-8.");
        }
        throw new BadRequestException("Chỉ nhận file .xlsx hoặc .csv");
    }

    static List<List<String>> readCsv(String text) {
        if (text.startsWith("\uFEFF")) {
            text = text.substring(1);
        }
        // Excel đặt vùng Việt Nam xuất CSV ngăn bằng dấu chấm phẩy
        int end = text.indexOf('\n');
        String header = end < 0 ? text : text.substring(0, end);
        char separator = header.chars().filter(c -> c == ';').count() > header.chars().filter(c -> c == ',').count()
                ? ';' : ',';

        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder cell = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (quoted) {
                if (c != '"') {
                    cell.append(c);
                } else if (i + 1 < text.length() && text.charAt(i + 1) == '"') {
                    cell.append('"');
                    i++;
                } else {
                    quoted = false;
                }
            } else if (c == '"' && cell.length() == 0) {
                quoted = true;
            } else if (c == separator) {
                row.add(cell.toString());
                cell.setLength(0);
            } else if (c == '\n') {
                row.add(cell.toString());
                cell.setLength(0);
                rows.add(row);
                row = new ArrayList<>();
            } else if (c != '\r') {
                cell.append(c);
            }
        }
        if (cell.length() > 0 || !row.isEmpty()) {
            row.add(cell.toString());
            rows.add(row);
        }
        return rows;
    }

    private static List<List<String>> readXlsx(byte[] content)
            throws IOException, SAXException, ParserConfigurationException {
        Map<String, byte[]> parts = new HashMap<>();
        TreeMap<Integer, String> sheets = new TreeMap<>();
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(content))) {
            for (ZipEntry entry = zip.getNextEntry(); entry != null; entry = zip.getNextEntry()) {
                String name = entry.getName();
                boolean sheet = name.matches("xl/worksheets/sheet\\d{1,4}\\.xml");
                if (!sheet && !name.equals("xl/sharedStrings.xml")) {
                    continue;
                }
                byte[] data = zip.readNBytes(MAX_PART_BYTES + 1);
                if (data.length > MAX_PART_BYTES) {
                    throw new BadRequestException("File Excel quá lớn. Hãy chia nhỏ danh sách.");
                }
                parts.put(name, data);
                if (sheet) {
                    sheets.put(Integer.parseInt(name.replaceAll("\\D", "")), name);
                }
            }
        }
        if (sheets.isEmpty()) {
            throw new BadRequestException("File Excel không có trang tính nào.");
        }

        List<String> shared = new ArrayList<>();
        if (parts.containsKey("xl/sharedStrings.xml")) {
            NodeList items = parse(parts.get("xl/sharedStrings.xml")).getElementsByTagName("si");
            for (int i = 0; i < items.getLength(); i++) {
                shared.add(textOf((Element) items.item(i)));
            }
        }

        List<List<String>> rows = new ArrayList<>();
        NodeList xmlRows = parse(parts.get(sheets.firstEntry().getValue())).getElementsByTagName("row");
        for (int i = 0; i < xmlRows.getLength(); i++) {
            NodeList cells = ((Element) xmlRows.item(i)).getElementsByTagName("c");
            List<String> row = new ArrayList<>();
            for (int j = 0; j < cells.getLength(); j++) {
                Element cell = (Element) cells.item(j);
                int column = columnOf(cell.getAttribute("r"), row.size());
                if (column >= MAX_COLUMNS) {
                    continue;
                }
                while (row.size() <= column) {
                    row.add("");
                }
                String type = cell.getAttribute("t");
                NodeList values = cell.getElementsByTagName("v");
                String value = values.getLength() == 0 ? "" : values.item(0).getTextContent();
                if (type.equals("s") && !value.isEmpty()) {
                    value = shared.get(Integer.parseInt(value));
                } else if (type.equals("inlineStr")) {
                    value = textOf(cell);
                }
                row.set(column, value);
            }
            rows.add(row);
        }
        return rows;
    }

    /** Ô "C5" nằm ở cột thứ 3. Ô không ghi địa chỉ thì nằm ngay sau ô trước. */
    private static int columnOf(String reference, int next) {
        int column = 0;
        for (int i = 0; i < reference.length() && Character.isLetter(reference.charAt(i)) && column <= MAX_COLUMNS; i++) {
            column = column * 26 + (Character.toUpperCase(reference.charAt(i)) - 'A' + 1);
        }
        return column == 0 ? next : column - 1;
    }

    private static String textOf(Element element) {
        NodeList texts = element.getElementsByTagName("t");
        StringBuilder value = new StringBuilder();
        for (int i = 0; i < texts.getLength(); i++) {
            value.append(texts.item(i).getTextContent());
        }
        return value.toString();
    }

    private static Document parse(byte[] xml) throws IOException, SAXException, ParserConfigurationException {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        // File do người dùng tải lên nên cấm DOCTYPE, tránh đọc file trên máy chủ (XXE)
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setXIncludeAware(false);
        factory.setExpandEntityReferences(false);
        return factory.newDocumentBuilder().parse(new ByteArrayInputStream(xml));
    }
}
