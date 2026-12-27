
package com.cit.submit.service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cit.submit.dto.StudentImportResponse;
import com.cit.submit.model.StudentImport;
import com.cit.submit.model.User;
import com.cit.submit.model.UserRole;
import com.cit.submit.repository.StudentImportRepository;
import com.cit.submit.repository.UserRepository;

@Service
public class StudentImportService {

    @Autowired
    private StudentImportRepository studentImportRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Import student data from Excel.
     * Only teachers and admins can import students.
     */
    public Map<String, Object> importStudentsFromExcel(
            MultipartFile file, Long userId) throws Exception {

        User importer = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        if (importer.getRole() != UserRole.ADMIN &&
                importer.getRole() != UserRole.TEACHER) {
            throw new Exception("Only teachers and admins can import students");
        }

        List<StudentImport> importedStudents = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        String importBatchId = UUID.randomUUID().toString();

        try (Workbook workbook = new XSSFWorkbook(file.getInputStream())) {

            Sheet sheet = workbook.getSheetAt(0);
            Row headerRow = sheet.getRow(0);

            if (headerRow == null) {
                throw new Exception("No data found in Excel file");
            }

            int emailCol = findColumnIndex(headerRow,
                    new String[]{"email", "student email", "email address"});

            int teamCol = findColumnIndex(headerRow,
                    new String[]{"team", "team code", "team name"});

            int nameCol = findColumnIndex(headerRow,
                    new String[]{"name", "student name", "full name"});

            int studentIdCol = findColumnIndex(headerRow,
                    new String[]{"student id", "id", "student number"});

            if (emailCol == -1 || teamCol == -1) {
                throw new Exception(
                        "Excel file must contain 'Email' and 'Team Code' columns");
            }

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {

                Row row = sheet.getRow(i);
                if (row == null) continue;

                try {
                    String email = getCellStringValue(row.getCell(emailCol))
                            .trim().toLowerCase();

                    String teamCode = getCellStringValue(row.getCell(teamCol))
                            .trim();

                    String studentName = nameCol != -1
                            ? getCellStringValue(row.getCell(nameCol)).trim()
                            : "";

                    String studentId = studentIdCol != -1
                            ? getCellStringValue(row.getCell(studentIdCol)).trim()
                            : "";

                    if (email.isEmpty()) {
                        errors.add("Row " + (i + 1) + ": Email is required");
                        continue;
                    }

                    if (teamCode.isEmpty()) {
                        errors.add("Row " + (i + 1) + ": Team code is required");
                        continue;
                    }

                    if (importedStudents.stream()
                            .anyMatch(s -> s.getEmail().equalsIgnoreCase(email))) {
                        errors.add("Row " + (i + 1)
                                + ": Duplicate email in file: " + email);
                        continue;
                    }

                    if (studentImportRepository.existsByEmail(email)) {
                        errors.add("Row " + (i + 1)
                                + ": Email already imported: " + email);
                        continue;
                    }

                    StudentImport studentImport = new StudentImport();

                    studentImport.setEmail(email);
                    studentImport.setTeamCode(teamCode);
                    studentImport.setStudentName(
                            studentName.isEmpty() ? null : studentName);
                    studentImport.setStudentId(
                            studentId.isEmpty() ? null : studentId);

                    studentImport.setImportedByUser(importer);
                    studentImport.setImportBatchId(importBatchId);
                    studentImport.setAuthorized(true);

                    importedStudents.add(studentImport);

                } catch (Exception e) {
                    errors.add("Row " + (i + 1) + ": " + e.getMessage());
                }
            }

            if (!importedStudents.isEmpty()) {
                studentImportRepository.saveAll(importedStudents);
            }

        } catch (IOException e) {
            throw new Exception("Error reading Excel file: " + e.getMessage());
        }

        Map<String, Object> result = new HashMap<>();

        result.put("importBatchId", importBatchId);
        result.put("successCount", importedStudents.size());
        result.put("errorCount", errors.size());
        result.put("errors", errors);

        result.put("importedStudents", importedStudents.stream()
                .map(StudentImportResponse::new)
                .collect(Collectors.toList()));

        return result;
    }

    /**
     * Get imported students.
     * Admins can view all records.
     * Teachers can view their own imported records.
     */
    public List<StudentImportResponse> getImportedStudents(Long userId)
            throws Exception {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        List<StudentImport> students;

        if (user.getRole() == UserRole.ADMIN) {

            students = studentImportRepository.findAll();

        } else if (user.getRole() == UserRole.TEACHER) {

            students = studentImportRepository
                    .findByImportedByUserId(userId);

        } else {
            throw new Exception(
                    "Only teachers and admins can view imported students");
        }

        return students.stream()
                .map(StudentImportResponse::new)
                .collect(Collectors.toList());
    }


/**
 * Manually authorize one student by email.
 */
public StudentImportResponse authorizeStudent(
        String email, String teamCode, String studentName, Long userId)
        throws Exception {

    User importer = userRepository.findById(userId)
            .orElseThrow(() -> new Exception("User not found"));

    if (importer.getRole() != UserRole.ADMIN &&
            importer.getRole() != UserRole.TEACHER) {
        throw new Exception("Only teachers and admins can authorize students");
    }

    if (email == null || email.trim().isEmpty()) {
        throw new Exception("Student email is required");
    }

    if (teamCode == null || teamCode.trim().isEmpty()) {
        throw new Exception("Team code is required");
    }

    email = email.trim().toLowerCase();
    teamCode = teamCode.trim();

    if (studentImportRepository.existsByEmail(email)) {
        throw new Exception("This student email is already imported");
    }

    StudentImport student = new StudentImport();

    student.setEmail(email);
    student.setTeamCode(teamCode);
    student.setStudentName(
            studentName == null || studentName.trim().isEmpty()
                    ? null : studentName.trim());

    student.setImportedByUser(importer);
    student.setImportBatchId(UUID.randomUUID().toString());
    student.setAuthorized(true);
    student.setIsRegistered(false);

    StudentImport saved = studentImportRepository.save(student);

    return new StudentImportResponse(saved);
}


    /**
     * Get students from a specific import batch.
     */
    public List<StudentImportResponse> getImportBatch(
            String batchId, Long userId) throws Exception {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        List<StudentImport> batch =
                studentImportRepository.findByImportBatchId(batchId);

        if (user.getRole() == UserRole.ADMIN) {
            // Admins can view any batch.
        } else if (user.getRole() == UserRole.TEACHER) {

            boolean ownsBatch = batch.stream()
                    .allMatch(student ->
                            student.getImportedByUser() != null &&
                            student.getImportedByUser().getId().equals(userId));

            if (batch.isEmpty() || !ownsBatch) {
                throw new Exception("You cannot access this import batch");
            }

        } else {
            throw new Exception(
                    "Only teachers and admins can view import batches");
        }

        return batch.stream()
                .map(StudentImportResponse::new)
                .collect(Collectors.toList());
    }

    /**
     * Get an authorized student by email during Google login.
     */
    public StudentImportResponse getStudentByEmail(String email)
            throws Exception {

        StudentImport student = studentImportRepository
                .findByEmailAndAuthorizedTrue(email.toLowerCase().trim())
                .orElseThrow(() -> new Exception(
                        "Student email is not authorized. Please contact your teacher."));

        return new StudentImportResponse(student);
    }

    /**
     * Mark a student as registered after successful Google login.
     */
    public void markStudentAsRegistered(String email) throws Exception {

        Optional<StudentImport> student =
                studentImportRepository.findByEmail(
                        email.toLowerCase().trim());

        if (student.isPresent()) {
            StudentImport s = student.get();
            s.setIsRegistered(true);
            studentImportRepository.save(s);
        }
    }

    /**
     * Delete an import batch.
     * Admins can delete any batch.
     * Teachers can delete their own batches.
     */
    public void deleteImportBatch(String batchId, Long userId)
            throws Exception {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        List<StudentImport> batch =
                studentImportRepository.findByImportBatchId(batchId);

        if (user.getRole() == UserRole.ADMIN) {
            // Admins can delete any batch.
        } else if (user.getRole() == UserRole.TEACHER) {

            boolean ownsBatch = batch.stream()
                    .allMatch(student ->
                            student.getImportedByUser() != null &&
                            student.getImportedByUser().getId().equals(userId));

            if (batch.isEmpty() || !ownsBatch) {
                throw new Exception("You cannot delete this import batch");
            }

        } else {
            throw new Exception(
                    "Only teachers and admins can delete import batches");
        }

        studentImportRepository.deleteAll(batch);
    }

    /**
     * Delete one imported student.
     */
    public void deleteStudent(Long studentImportId, Long userId)
            throws Exception {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found"));

        StudentImport student = studentImportRepository.findById(studentImportId)
                .orElseThrow(() -> new Exception("Imported student not found"));

        if (user.getRole() == UserRole.ADMIN) {
            // Admins can delete any imported student.
        } else if (user.getRole() == UserRole.TEACHER) {

            if (student.getImportedByUser() == null ||
                    !student.getImportedByUser().getId().equals(userId)) {
                throw new Exception("You cannot delete this imported student");
            }

        } else {
            throw new Exception(
                    "Only teachers and admins can delete imported students");
        }

        studentImportRepository.delete(student);
    }

    /**
     * Find column index by possible header names.
     */
    private int findColumnIndex(Row headerRow, String[] possibleNames) {

        for (int i = 0; i < headerRow.getLastCellNum(); i++) {

            String cellValue = getCellStringValue(headerRow.getCell(i))
                    .toLowerCase().trim();

            for (String name : possibleNames) {
                if (cellValue.equalsIgnoreCase(name)) {
                    return i;
                }
            }
        }

        return -1;
    }

    /**
     * Safely get a string value from an Excel cell.
     */
    private String getCellStringValue(Cell cell) {

        if (cell == null) {
            return "";
        }

        switch (cell.getCellType()) {

            case STRING:
                return cell.getStringCellValue();

            case NUMERIC:
                return String.valueOf((int) cell.getNumericCellValue());

            case BOOLEAN:
                return String.valueOf(cell.getBooleanCellValue());

            default:
                return "";
        }
    }
}
