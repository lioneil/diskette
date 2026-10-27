<?php

use App\Mcp\Servers\DisketteServer;
use Laravel\Mcp\Facades\Mcp;

Mcp::local('diskette', DisketteServer::class);
