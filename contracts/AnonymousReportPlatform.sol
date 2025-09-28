// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract AnonymousReportPlatform {
    struct Report {
        uint256 id;
        string title;
        string content;
        string category;
        uint256 timestamp;
    }

    uint256 public reportCount;
    mapping(uint256 => Report) public reports;

    // Category counters
    mapping(string => uint256) private categoryCount;
    string[] private categoryList;

    // Event emitted when a report is submitted
    event ReportSubmitted(
        uint256 id,
        string title,
        string category,
        uint256 timestamp
    );

    /// @notice Submit a new report
    /// @param _title Title of the report
    /// @param _content Content/description of the report
    /// @param _category Category of the report
    function submitReport(
        string memory _title,
        string memory _content,
        string memory _category
    ) public {
        reportCount += 1;

        reports[reportCount] = Report({
            id: reportCount,
            title: _title,
            content: _content,
            category: _category,
            timestamp: block.timestamp
        });

        // Update category counter
        if (categoryCount[_category] == 0) {
            categoryList.push(_category);
        }
        categoryCount[_category] += 1;

        emit ReportSubmitted(reportCount, _title, _category, block.timestamp);
    }

    /// @notice Get details of a specific report by ID
    function getReport(uint256 _id) public view returns (
        uint256 id,
        string memory title,
        string memory content,
        string memory category,
        uint256 timestamp
    ) {
        Report storage r = reports[_id];
        return (r.id, r.title, r.content, r.category, r.timestamp);
    }

    /// @notice Get the count of reports for a given category
    function getCategoryCount(string memory _category) public view returns (uint256) {
        return categoryCount[_category];
    }

    /// @notice Get all categories that have reports
    function getAllCategories() public view returns (string[] memory) {
        return categoryList;
    }

    /// @notice Get statistics of all categories (names and counts)
    function getCategoryStatistics() public view returns (string[] memory, uint256[] memory) {
        uint256[] memory counts = new uint256[](categoryList.length);
        for (uint256 i = 0; i < categoryList.length; i++) {
            counts[i] = categoryCount[categoryList[i]];
        }
        return (categoryList, counts);
    }
}
