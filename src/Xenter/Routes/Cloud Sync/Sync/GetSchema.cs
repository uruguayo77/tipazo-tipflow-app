using Dapper;
using Npgsql;
using FastEndpoints;
using Xenter.Data; // Assuming namespace for models like SchemaChangeRequest, adjust if needed
using Xenter.Services; // For IDatabaseConnectionFactory if applicable

public class GetSchema : EndpointWithoutRequest<SchemaChangeRequest>
{
    private readonly IDatabaseConnectionFactory _connectionFactory;

    public GetSchema(IDatabaseConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public override void Configure()
    {
        Get("/api/cloud-sync/sync/schema");
        AllowAnonymous(); // Adjust permissions as needed
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        await using var connection = _connectionFactory.CreateConnection();

        var schemas = await connection.QueryAsync<string>(
            "SELECT nspname FROM pg_namespace WHERE nspname !~ '^pg_' AND nspname != 'information_schema'");

        var schemaChangeRequest = new SchemaChangeRequest();

        foreach (var schemaName in schemas)
        {
            var schemaDef = new SchemaDefinition { SchemaName = schemaName };

            var tables = await connection.QueryAsync<string>(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = @schema AND table_type = 'BASE TABLE'",
                new { schema = schemaName });

            foreach (var tableName in tables)
            {
                var tableDef = new TableDefinition { ChangeType = ChangeType.Add, Name = tableName };

                var columns = await connection.QueryAsync<ColumnDefinition>(
                    @"SELECT 
                        c.column_name AS Name,
                        c.data_type AS DataType,
                        CASE WHEN c.is_nullable = 'YES' THEN true ELSE false END AS IsNullable,
                        c.character_maximum_length AS MaxLength,
                        CASE WHEN pk.column_name IS NOT NULL THEN true ELSE false END AS IsPrimaryKey
                    FROM information_schema.columns c
                    LEFT JOIN (
                        SELECT column_name
                        FROM information_schema.key_column_usage
                        WHERE table_schema = @schema AND table_name = @table AND constraint_name LIKE '%pkey%'
                    ) pk ON c.column_name = pk.column_name
                    WHERE c.table_schema = @schema AND c.table_name = @table",
                    new { schema = schemaName, table = tableName });

                foreach (var col in columns)
                {
                    col.ChangeType = ChangeType.Add;
                }

                tableDef.Columns = columns.ToList();
                schemaDef.Tables.Add(tableDef);
            }

            schemaChangeRequest.Schemas.Add(schemaDef);
        }

        await SendOkAsync(schemaChangeRequest, ct);
    }
} 