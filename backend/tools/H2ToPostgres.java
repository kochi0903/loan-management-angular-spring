import java.sql.*;
import java.util.List;

/** One-time migration; refuses to merge into a nonempty destination. */
public class H2ToPostgres {
    public static void main(String[] args) throws Exception {
        String sourceUrl = "jdbc:h2:file:./data/loans;ACCESS_MODE_DATA=r;IFEXISTS=TRUE";
        String targetUrl = System.getenv().getOrDefault("DB_URL", "jdbc:postgresql://localhost:15432/loans");
        String username = System.getenv().getOrDefault("DB_USERNAME", "loans");
        String password = System.getenv().getOrDefault("DB_PASSWORD", "loans_local");
        try (Connection source = DriverManager.getConnection(sourceUrl, "sa", "");
             Connection target = DriverManager.getConnection(targetUrl, username, password)) {
            target.setAutoCommit(false);
            try {
                try (Statement lock = target.createStatement()) {
                    lock.execute("LOCK TABLE accounts, loans, repayments IN ACCESS EXCLUSIVE MODE");
                }
                for (String table : List.of("accounts", "loans", "repayments")) {
                    if (count(target, table) != 0) throw new IllegalStateException("Destination is not empty: " + table);
                }
                copy(source, target, "accounts", "id,email,name,password_hash,role");
                copy(source, target, "loans", "id,created_at,principal,purpose,remaining_balance,status,borrower_id,lender_id");
                copy(source, target, "repayments", "id,amount,confirmed_at,created_at,status,loan_id");
                for (String table : List.of("accounts", "loans", "repayments")) {
                    long original = count(source, table), migrated = count(target, table);
                    if (original != migrated) throw new IllegalStateException("Count mismatch for " + table);
                    try (Statement sequence = target.createStatement()) {
                        sequence.execute("SELECT setval(pg_get_serial_sequence('" + table + "', 'id'), COALESCE((SELECT MAX(id) FROM " + table + "), 1), EXISTS(SELECT 1 FROM " + table + "))");
                    }
                    System.out.println(table + ": " + migrated);
                }
                target.commit();
                System.out.println("Migration committed successfully.");
            } catch (Exception e) {
                target.rollback();
                throw e;
            }
        }
    }

    private static long count(Connection connection, String table) throws SQLException {
        try (Statement statement = connection.createStatement(); ResultSet result = statement.executeQuery("SELECT COUNT(*) FROM " + table)) {
            result.next(); return result.getLong(1);
        }
    }

    private static void copy(Connection source, Connection target, String table, String columns) throws SQLException {
        String[] names = columns.split(",");
        String placeholders = String.join(",", java.util.Collections.nCopies(names.length, "?"));
        try (Statement query = source.createStatement(); ResultSet rows = query.executeQuery("SELECT " + columns + " FROM " + table);
             PreparedStatement insert = target.prepareStatement("INSERT INTO " + table + " (" + columns + ") VALUES (" + placeholders + ")")) {
            while (rows.next()) {
                for (int i = 1; i <= names.length; i++) {
                    if (names[i - 1].equals("role") || names[i - 1].equals("status")) insert.setString(i, rows.getString(i));
                    else insert.setObject(i, rows.getObject(i));
                }
                insert.executeUpdate();
            }
        }
    }
}
