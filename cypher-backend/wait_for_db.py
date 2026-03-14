import time
import pymysql
import sys

db_url = "mysql+pymysql://root:password@localhost:3306/cypher_platform"
max_retries = 30

for i in range(max_retries):
    try:
        conn = pymysql.connect(host='localhost', port=3306, user='root', password='password', database='cypher_platform')
        conn.close()
        print("Database is up!")
        sys.exit(0)
    except Exception as e:
        print(f"Waiting for database... ({i+1}/{max_retries}) | Error: {e}")
        time.sleep(2)

print("Database did not become available in time.")
sys.exit(1)
